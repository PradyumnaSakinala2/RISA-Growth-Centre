"use client";

import React, { useMemo, useRef, useState } from "react";
import { ChevronDown, Plus } from "lucide-react";
import { useStore } from "@/store/useStore";
import { SPONSOR_COMPANIES } from "@/lib/sponsorIntelData";

interface CompanyOption {
  name: string;
  brandId?: string;
  industry: string;
  source: "CRM" | "INTEL";
}

interface CompanyComboInputProps {
  value: string;
  onChange: (companyName: string, brandId?: string) => void;
  placeholder?: string;
  required?: boolean;
  className?: string;
}

export function CompanyComboInput({
  value,
  onChange,
  placeholder = "Type any company name or search directory…",
  required = false,
  className = "",
}: CompanyComboInputProps) {
  const { brands } = useStore();
  const [isOpen, setIsOpen] = useState(false);
  const blurTimer = useRef<number | null>(null);

  const allOptions = useMemo<CompanyOption[]>(() => {
    const map = new Map<string, CompanyOption>();
    brands.forEach((b) => {
      const key = b.name.trim().toLowerCase();
      if (!map.has(key)) {
        map.set(key, {
          name: b.name,
          brandId: b.id,
          industry: b.industry || b.category,
          source: "CRM",
        });
      }
    });
    SPONSOR_COMPANIES.forEach((sc) => {
      const key = sc.name.trim().toLowerCase();
      if (!map.has(key)) {
        map.set(key, {
          name: sc.name,
          industry: sc.industry,
          source: "INTEL",
        });
      }
    });
    return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name));
  }, [brands]);

  const filtered = useMemo(() => {
    const q = value.trim().toLowerCase();
    if (!q) return allOptions.slice(0, 60);
    return allOptions
      .filter(
        (opt) =>
          opt.name.toLowerCase().includes(q) || opt.industry.toLowerCase().includes(q)
      )
      .slice(0, 60);
  }, [allOptions, value]);

  const hasExactMatch = useMemo(() => {
    const q = value.trim().toLowerCase();
    if (!q) return true;
    return allOptions.some((o) => o.name.trim().toLowerCase() === q);
  }, [allOptions, value]);

  const resolveBrandId = (companyName: string) => {
    const hit = brands.find(
      (b) => b.name.trim().toLowerCase() === companyName.trim().toLowerCase()
    );
    return hit?.id;
  };

  return (
    <div className={`relative ${className}`}>
      <div className="relative">
        <input
          type="text"
          required={required}
          value={value}
          placeholder={placeholder}
          onFocus={() => {
            if (blurTimer.current) window.clearTimeout(blurTimer.current);
            setIsOpen(true);
          }}
          onBlur={() => {
            blurTimer.current = window.setTimeout(() => setIsOpen(false), 160);
          }}
          onChange={(e) => {
            const nextVal = e.target.value;
            onChange(nextVal, resolveBrandId(nextVal));
            setIsOpen(true);
          }}
          className="w-full h-9 pl-3 pr-8 rounded-lg border border-slate-200 bg-white text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-orange-400"
        />
        <ChevronDown
          size={13}
          className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400"
        />
      </div>

      {isOpen && (
        <div className="absolute left-0 right-0 mt-1 max-h-52 overflow-y-auto bg-white border border-slate-200 rounded-xl shadow-lg z-50 divide-y divide-slate-100 text-xs">
          {value.trim() && !hasExactMatch && (
            <button
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                onChange(value.trim(), undefined);
                setIsOpen(false);
              }}
              className="w-full px-3 py-2 text-left bg-orange-50/70 hover:bg-orange-100/70 text-[#EA580C] font-semibold flex items-center gap-1.5"
            >
              <Plus size={12} />
              <span>Use manual entry: &ldquo;{value.trim()}&rdquo;</span>
            </button>
          )}
          {filtered.map((opt) => (
            <button
              key={opt.name}
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                onChange(opt.name, opt.brandId);
                setIsOpen(false);
              }}
              className="w-full px-3 py-2 text-left hover:bg-orange-50/50 flex items-center justify-between gap-2"
            >
              <span className="font-medium text-slate-900 truncate">{opt.name}</span>
              <span className="text-[10.5px] text-slate-400 shrink-0 truncate max-w-[140px]">
                {opt.industry}
              </span>
            </button>
          ))}
          {filtered.length === 0 && !value.trim() && (
            <div className="px-3 py-2 text-slate-400">Type any company name</div>
          )}
        </div>
      )}
    </div>
  );
}
