# MERIDIAN — Growth Command Centre

**MERIDIAN** is an AI-assisted growth and sponsorship operations platform that brings sponsor intelligence, relationship mapping, deal management, finance tracking and team execution into one workspace.

It is designed for teams running sponsorship-led campaigns and partnerships who need a shared view of prospects, relationships, pipeline progress, follow-ups and financial outcomes.

## Product

**Live application:** https://risa-growth-centre.vercel.app/?ws=COMMAND_CENTER#COMMAND_CENTER

## What MERIDIAN does

- **Command Centre** — a consolidated view of growth activity and operational priorities.
- **Sponsor Intelligence** — research and prioritisation of potential sponsor companies.
- **Alumni Network** — relationship discovery and network visualisation to identify warm-introduction paths.
- **Deal Room** — manage partnership opportunities, stages and follow-up actions.
- **Finance & Team Operations** — coordinate execution and monitor financial and operational records.
- **AI Copilot** — ask questions about the platform's operational context and use AI-assisted workflows.

## Product approach

The platform is built around a practical growth workflow:

1. Identify and prioritise relevant sponsor prospects.
2. Find relationship paths and potential warm introductions.
3. Track outreach, opportunities and deal progression.
4. Coordinate owners, tasks and follow-ups.
5. Monitor financial progress using clearly defined measures.
6. Use the AI copilot to retrieve context and assist with operational decisions.

A key product principle is to avoid treating outreach, opportunity value, signed commitments and cash collected as interchangeable metrics. Financial reporting should distinguish these states and be reconciled with authoritative records before being used for decisions.

## Technology

The application uses a Next.js and React frontend with TypeScript, API routes and configurable AI integrations. Refer to `package.json` and `.env.example` for the exact dependencies, scripts and configuration variables.

## Run locally

### Prerequisites

- Node.js (LTS recommended)
- npm

### Setup

```bash
npm install
cp .env.example .env.local
```

Add credentials for the integrations you intend to use to `.env.local`. Do not commit secrets or API keys.

### Development

```bash
npm run dev
```

Open http://localhost:3000.

### Production build

```bash
npm run build
npm start
```

## Repository structure

```
src/
  app/                 Application routes and API handlers
  components/
    ai/                AI assistant components
    layout/            Application shell and navigation
    ui/                Shared interface components
    workspaces/        Product workspaces
  lib/
    ai/                AI providers, tools and knowledge retrieval
    *.ts               Product data and domain logic
  store/               Application state
scripts/               Data ingestion, schema and evaluation utilities
public/data/           Geographic reference data
```

## Data and deployment notes

This repository includes demonstration and seeded data. Do not treat illustrative records or sample metrics as verified live business results. Before using MERIDIAN with real organisations or personal information, review access controls, data handling, retention, privacy and security requirements.

The live application URL currently uses the original deployment address. A separate deployment or domain update may be needed if you want the public URL to use MERIDIAN branding throughout.

## Project context

MERIDIAN was developed from a growth-operations challenge brief and extended into a working product concept. The work covers problem framing, workflow design, product architecture, implementation and AI-assisted development.

## Author

**Pradyumna Sakinala**  
IIT Kharagpur
