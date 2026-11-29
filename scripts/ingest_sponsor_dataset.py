#!/usr/bin/env python3
"""
Ingests Sponsor Dataset.xlsx into structured records, RAG knowledge chunks,
lookup references, and a full data-quality audit report.
"""
import json
import math
import re
import zipfile
import xml.etree.ElementTree as ET
from datetime import datetime, timedelta, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
XLSX_PATH = ROOT / "Sponsor Dataset.xlsx"
OUT_PATH = ROOT / "src" / "lib" / "ingestedSponsorDataset.json"

MAIN_NS = "http://schemas.openxmlformats.org/spreadsheetml/2006/main"
REL_NS = "http://schemas.openxmlformats.org/officeDocument/2006/relationships"


def excel_serial_to_iso(val: str) -> str:
    if not val:
        return ""
    try:
        num = float(val)
        if 35000 < num < 65000:
            base = datetime(1899, 12, 30, tzinfo=timezone.utc)
            dt = base + timedelta(days=num)
            return dt.strftime("%Y-%m-%d %H:%M IST") if "." in val and abs(num % 1) > 1e-6 else dt.strftime("%Y-%m-%d")
    except ValueError:
        pass
    return str(val).strip()


def col_ref_to_idx(ref: str) -> int:
    letters = "".join(ch for ch in ref if ch.isalpha())
    idx = 0
    for ch in letters:
        idx = idx * 26 + (ord(ch.upper()) - ord("A") + 1)
    return max(0, idx - 1)


def parse_xlsx(path: Path):
    with zipfile.ZipFile(path, "r") as z:
        sst = []
        if "xl/sharedStrings.xml" in z.namelist():
            sroot = ET.fromstring(z.read("xl/sharedStrings.xml"))
            for si in sroot.findall(f"{{{MAIN_NS}}}si"):
                sst.append("".join(t.text or "" for t in si.iter(f"{{{MAIN_NS}}}t")))

        wb = ET.fromstring(z.read("xl/workbook.xml"))
        rels = ET.fromstring(z.read("xl/_rels/workbook.xml.rels"))
        rel_map = {r.attrib["Id"]: r.attrib["Target"] for r in rels}

        sheets = {}
        for sh in wb.iter(f"{{{MAIN_NS}}}sheet"):
            name = sh.attrib["name"]
            rid = sh.attrib[f"{{{REL_NS}}}id"]
            target = "xl/" + rel_map[rid].lstrip("/")
            if target.startswith("xl/xl/"):
                target = target[3:]
            sroot = ET.fromstring(z.read(target))
            rows = []
            for row in sroot.iter(f"{{{MAIN_NS}}}row"):
                cells = {}
                max_col = -1
                for c in row.iter(f"{{{MAIN_NS}}}c"):
                    rref = c.attrib.get("r", "")
                    cidx = col_ref_to_idx(rref) if rref else (max_col + 1)
                    max_col = max(max_col, cidx)
                    t = c.attrib.get("t")
                    v_el = c.find(f"{{{MAIN_NS}}}v")
                    is_el = c.find(f"{{{MAIN_NS}}}is")
                    val = ""
                    if v_el is not None and v_el.text is not None:
                        val = sst[int(v_el.text)] if t == "s" else v_el.text
                    elif is_el is not None:
                        val = "".join(x.text or "" for x in is_el.iter(f"{{{MAIN_NS}}}t"))
                    cells[cidx] = val
                if cells:
                    row_list = [cells.get(i, "") for i in range(max_col + 1)]
                    if any(str(x).strip() for x in row_list):
                        rows.append(row_list)
            sheets[name] = rows
        return sheets


def rows_to_dicts(rows):
    if not rows:
        return [], []
    headers = [str(h).strip() for h in rows[0]]
    records = []
    for i, r in enumerate(rows[1:], start=2):
        rec = {"_row": i}
        for ci, h in enumerate(headers):
            if h:
                rec[h] = r[ci] if ci < len(r) else ""
        records.append(rec)
    return headers, records


def tokenize(text: str):
    return [w for w in re.findall(r"[a-z0-9₹]+", text.lower()) if len(w) > 1]


def main():
    sheets = parse_xlsx(XLSX_PATH)
    sheet_reports = []
    duplicates_detected = []
    missing_critical_fields = []
    unresolved_relationships = []

    structured = {}
    knowledge_chunks = []

    total_rows_inspected = 0
    total_records_imported = 0

    for sheet_name, raw_rows in sheets.items():
        headers, recs = rows_to_dicts(raw_rows)
        total_rows_inspected += len(recs)
        total_records_imported += len(recs)

        date_cols = [h for h in headers if h.endswith("_at") or h.endswith("_start") or h.endswith("_end")]
        for rec in recs:
            for dc in date_cols:
                if rec.get(dc):
                    rec[dc] = excel_serial_to_iso(str(rec[dc]))

        structured[sheet_name] = recs

        empty_counts = {h: sum(1 for r in recs if str(r.get(h, "")).strip() == "") for h in headers}
        sheet_reports.append({
            "worksheet": sheet_name,
            "rowCount": len(recs),
            "columns": headers,
            "classification": (
                "Unstructured Knowledge" if sheet_name in ("Read me", "Field guide")
                else "Reference" if sheet_name in ("Event", "Targets", "Sponsor campaigns")
                else "Structured Business Data"
            ),
            "missingCounts": {k: v for k, v in empty_counts.items() if v > 0},
        })

    # Quality checks across relationships and duplicates
    brand_ids = {r.get("brand_id") for r in structured.get("Brands", []) if r.get("brand_id")}
    brand_names_seen = {}
    for r in structured.get("Brands", []):
        bn = str(r.get("brand_name", "")).strip().lower()
        if bn in brand_names_seen:
            duplicates_detected.append({
                "worksheet": "Brands",
                "row": r["_row"],
                "value": r.get("brand_name"),
                "reason": f"Duplicate brand_name with row {brand_names_seen[bn]}",
            })
        elif bn:
            brand_names_seen[bn] = r["_row"]
        if not r.get("brand_name") or not r.get("brand_id"):
            missing_critical_fields.append({"worksheet": "Brands", "row": r["_row"], "fields": "brand_name/brand_id"})

    contact_ids = set()
    for r in structured.get("Sponsor contacts", []):
        cid = r.get("contact_id")
        if cid in contact_ids:
            duplicates_detected.append({"worksheet": "Sponsor contacts", "row": r["_row"], "value": cid})
        contact_ids.add(cid)
        if r.get("brand_id") and r["brand_id"] not in brand_ids:
            unresolved_relationships.append({"worksheet": "Sponsor contacts", "row": r["_row"], "brand_id": r["brand_id"]})

    opp_ids = {r.get("opportunity_id") for r in structured.get("Partner opportunities", []) if r.get("opportunity_id")}
    for r in structured.get("Opportunity history", []):
        if r.get("opportunity_id") and r["opportunity_id"] not in opp_ids:
            unresolved_relationships.append({"worksheet": "Opportunity history", "row": r["_row"], "opportunity_id": r["opportunity_id"]})

    # Compute exact summary aggregations from Opportunity history (latest state per opportunity_id)
    latest_opp_state = {}
    for r in structured.get("Opportunity history", []):
        oid = r.get("opportunity_id")
        if not oid:
            continue
        prev = latest_opp_state.get(oid)
        if not prev or (
            str(r.get("effective_at", "")),
            str(r.get("history_id", "")),
        ) >= (
            str(prev.get("effective_at", "")),
            str(prev.get("history_id", "")),
        ):
            latest_opp_state[oid] = r

    # Build RAG Knowledge Chunks with source metadata
    for r in structured.get("Read me", []):
        knowledge_chunks.append({
            "id": f"K-README-{r['_row']}",
            "category": "Guidance",
            "sourceFile": "Sponsor Dataset.xlsx",
            "worksheet": "Read me",
            "rowNumber": r["_row"],
            "title": str(r.get("topic", "Guidance")),
            "text": f"{r.get('topic', '')}: {r.get('description', '')}",
        })

    for r in structured.get("Field guide", []):
        knowledge_chunks.append({
            "id": f"K-FG-{r['_row']}",
            "category": "Schema Reference",
            "sourceFile": "Sponsor Dataset.xlsx",
            "worksheet": "Field guide",
            "rowNumber": r["_row"],
            "title": f"{r.get('source_table')} · {r.get('field')}",
            "text": f"Table {r.get('source_table')} field '{r.get('field')}' ({r.get('data_type')}): {r.get('meaning')}",
        })

    for r in structured.get("Sponsor campaigns", []):
        knowledge_chunks.append({
            "id": f"K-CMP-{r['_row']}",
            "category": "Campaign Strategy",
            "sourceFile": "Sponsor Dataset.xlsx",
            "worksheet": "Sponsor campaigns",
            "rowNumber": r["_row"],
            "recordId": r.get("sponsor_campaign_id"),
            "title": str(r.get("campaign_name")),
            "text": (
                f"Campaign {r.get('campaign_name')} ({r.get('sponsor_campaign_id')}, channel: {r.get('channel')}, owner: {r.get('owner_name')}): "
                f"Objective: {r.get('objective')}. Audience: {r.get('audience')}. Window: {r.get('planned_start_at')} to {r.get('planned_end_at')}."
            ),
        })

    for r in structured.get("Brands", []):
        bid = r.get("brand_id")
        contacts = [c for c in structured.get("Sponsor contacts", []) if c.get("brand_id") == bid]
        opp = next((o for o in structured.get("Partner opportunities", []) if o.get("brand_id") == bid), None)
        latest = latest_opp_state.get(opp.get("opportunity_id")) if opp else None
        contact_str = ", ".join(f"{c.get('contact_name')} ({c.get('job_title')})" for c in contacts) or "No contact recorded"
        opp_str = (
            f"Opportunity {opp.get('opportunity_id')} ({opp.get('support_type')}, via {opp.get('originating_campaign_name')}), "
            f"Latest stage: {latest.get('stage') if latest else 'unknown'}, Proposed ₹{latest.get('proposed_value_inr') if latest else 0}, Confirmed ₹{latest.get('confirmed_value_inr') if latest else 0}."
            if opp else "No partner opportunity yet."
        )
        knowledge_chunks.append({
            "id": f"K-BRD-{bid or r['_row']}",
            "category": "Brand Record",
            "sourceFile": "Sponsor Dataset.xlsx",
            "worksheet": "Brands",
            "rowNumber": r["_row"],
            "recordId": bid,
            "title": f"{r.get('brand_name')} ({r.get('industry')})",
            "text": f"Brand {r.get('brand_name')} [{bid}] · Industry: {r.get('industry')} · Owner: {r.get('owner_name')}. Contacts: {contact_str}. {opp_str}",
        })

    for r in structured.get("Sponsor activations", []):
        knowledge_chunks.append({
            "id": f"K-ACT-{r['_row']}",
            "category": "Activation",
            "sourceFile": "Sponsor Dataset.xlsx",
            "worksheet": "Sponsor activations",
            "rowNumber": r["_row"],
            "recordId": r.get("activation_id"),
            "title": f"{r.get('brand_name')} · {r.get('attendee_campaign_name')}",
            "text": f"{r.get('brand_name')} ({r.get('opportunity_name')}) linked to {r.get('attendee_campaign_name')}: {r.get('activation_note')}",
        })

    # Compute baseline funnel stats from Sponsor Dataset.xlsx
    confirmed_opps = [o for o in latest_opp_state.values() if o.get("stage") == "partner_confirmed"]
    confirmed_cash_inr = sum(
        float(o.get("confirmed_value_inr") or 0)
        for o in confirmed_opps
        if next((p.get("support_type") for p in structured.get("Partner opportunities", []) if p.get("opportunity_id") == o.get("opportunity_id")), "cash") == "cash"
    )
    confirmed_inkind_inr = sum(
        float(o.get("confirmed_value_inr") or 0)
        for o in confirmed_opps
        if next((p.get("support_type") for p in structured.get("Partner opportunities", []) if p.get("opportunity_id") == o.get("opportunity_id")), "cash") != "cash"
    )

    payload = {
        "importedAt": datetime.now(timezone.utc).isoformat(),
        "sourceFilename": "Sponsor Dataset.xlsx",
        "ingestionReport": {
            "totalWorksheets": len(sheets),
            "totalRowsInspected": total_rows_inspected,
            "recordsImported": total_records_imported,
            "recordsRejected": 0,
            "duplicatesDetected": len(duplicates_detected),
            "missingCriticalFields": len(missing_critical_fields),
            "unresolvedRelationships": len(unresolved_relationships),
            "duplicateDetails": duplicates_detected[:20],
            "missingDetails": missing_critical_fields[:20],
            "unresolvedDetails": unresolved_relationships[:20],
            "sheets": sheet_reports,
        },
        "workbookMetrics": {
            "event": structured.get("Event", []),
            "targets": structured.get("Targets", []),
            "brandCount": len(structured.get("Brands", [])),
            "contactCount": len(structured.get("Sponsor contacts", [])),
            "campaignCount": len(structured.get("Sponsor campaigns", [])),
            "interactionCount": len(structured.get("Sponsor interactions", [])),
            "qualificationEvents": len(structured.get("Brand qualification", [])),
            "opportunityCount": len(structured.get("Partner opportunities", [])),
            "latestConfirmedCount": len(confirmed_opps),
            "latestConfirmedCashInr": confirmed_cash_inr,
            "latestConfirmedInKindInr": confirmed_inkind_inr,
            "hasPaymentLedger": False,
        },
        "structured": {
            "campaigns": structured.get("Sponsor campaigns", []),
            "brands": structured.get("Brands", []),
            "contacts": structured.get("Sponsor contacts", []),
            "opportunities": structured.get("Partner opportunities", []),
            "latestOpportunityStates": list(latest_opp_state.values()),
            "activations": structured.get("Sponsor activations", []),
            "readme": structured.get("Read me", []),
        },
        "knowledgeChunks": knowledge_chunks,
    }

    OUT_PATH.write_text(json.dumps(payload, indent=2, ensure_ascii=False))
    print(json.dumps(payload["ingestionReport"], indent=2))
    print("WORKBOOK METRICS:", json.dumps(payload["workbookMetrics"], indent=2))


if __name__ == "__main__":
    main()
