# AeroBalance – Aircraft Weight & Balance Simulator

> **CRITICAL EDUCATIONAL LIMITATION:** AeroBalance is strictly an **educational simulator**, not an operational flight-release, dispatch, or airworthiness tool. All bundled example aircraft (`AeroTrainer AT-400`) are fictional and synthetic. Real-world aircraft weight, moment, loading, fuel, and CG envelope limits must always be verified directly against the aircraft's approved Flight Manual (POH/AFM) and current Weight & Balance record.

## Overview

AeroBalance helps trainee pilots, flight instructors, aviation students, ground-handling personnel, and engineering learners explore how passengers, baggage, cargo, and fuel loads affect an aircraft's total weight, total moment, longitudinal center of gravity (CG), and polygonal CG envelope compliance.

### Key Implemented Capabilities

- **Operations Dashboard (`/`)**: Live weight, moment, CG, Recharts polygonal CG envelope preview, separated four-state evaluation panel, and recent scenario quick-loading.
- **Aircraft Profiles (`/aircraft`)**: Configure basic empty weight (authoritative arm or moment input modes), loading stations (positive/zero/negative arms relative to datum), maximum weight limits, multi-vertex polygonal CG envelopes, traceable `SourceReference` metadata, and bundled fictional demo profile (`AeroTrainer AT-400`).
- **Weight & Balance Calculator (`/calculator`)**: Real-time station loading spreadsheet with decimal input guards, non-destructive empty baseline simulation overrides, per-item moments, zero-fuel breakdown, and inline invalid-input safety.
- **2D Interactive Loading Simulator (`/simulator`)**: Proportional top-view SVG blueprint with fuselage bay clustering, mirrored wing fuel tank indicators, datum reference line, allowable CG span band, live CG marker, HTML5 drag-and-drop payload reassignment, and keyboard/select station parity.
- **CG Envelope & Validation (`/envelope`)**: Interactive Recharts scatter/polygon chart (including Zero-Fuel CG trajectory) and strict four-state diagnostics (`Calculation Completed`, `Weight Limits`, `CG Envelope`, and `Source Classification`) that never emit false compliance passes when operating limits or envelopes are unavailable.
- **Scenario Management & Comparison (`/scenarios`)**: Deeply isolated scenario creation, workbench capture, duplication, per-scenario editing, workbench restoration, and side-by-side deltas (`weight`, `moment`, `CG shift direction`, per-station diffs) with cross-profile datum guards.
- **Local-First Persistence & Backup (`/settings`)**: Partitioned browser `localStorage` repository (`aerobalance.v1.*`) with Zod quarantine recovery, SSR-safe async client hydration, display decimal preferences, storage usage inspection, two-step storage clear, and JSON backup export/restore.
- **Educational PDF Reports (`/reports`)**: Multi-page printable & downloadable letter-size PDF summaries (`jsPDF` + `jspdf-autotable`) containing itemized moments, native vector CG envelope plots, validation tables, source citations, fictional demo stamps, and mandatory safety footers.
- **Full shadcn/ui Operations Shell & Quick Menus**: Collapsible full-height navigation `Sidebar`, mobile sheet drawer, topbar `DropdownMenu` switchers for live **Imperial (`lb / in`) <-> Metric (`kg / mm`)** units and global decimal precision, beginner-friendly plain-English **Glossary `Tooltip` / `HoverCard` explanations** on every key weight-and-balance variable, `Skeleton` loading states, and accessible calendar **`DatePicker`** controls (`react-day-picker` + `date-fns`) for POH revisions and report study dates.

- **Educational Reference Guide (`/guide`)**: Core weight-and-balance formulas, terminology, and compliance principles.

## Mathematical Invariants

All calculations execute exclusively inside pure TypeScript modules under `src/domain/`:

```text
Moment        = Weight × Arm
Total Weight  = Empty Weight + Σ(Enabled Load Weights)
Total Moment  = Empty Moment + Σ(Enabled Load Moments)
Calculated CG = Total Moment ÷ Total Weight   (valid only when Total Weight > 0 and finite)
```

- Internal IEEE-754 floating-point precision is preserved through Neumaier compensated summation (`neumaierSum`), with `-0` normalized before formatting.
- Display rounding happens strictly in `src/domain/calculations/formatters.ts` and `display-units.ts`, honoring global Weight and CG precision preferences without mutating stored native values.
- Supports coherent **Imperial (`lb` / `in` / `lb-in`)** and **Metric SI (`kg` / `mm` / `kg-mm`)** systems natively and dynamically at presentation time, with mixed-unit inputs rejected before computation.

## Tech Stack

- **Framework**: Next.js `16.5.3` (App Router, Turbopack, `cacheComponents: true`)
- **Language**: React `19.3.1`, TypeScript `5.9.3` (`strict: true`)
- **Styling & UI**: Tailwind CSS `4.3.3`, shadcn/ui (`radix-ui`), `lucide-react`
- **Forms & Validation**: React Hook Form `7`, Zod `4`
- **Charts & PDF**: Recharts `3`, `jsPDF` `4` + `jspdf-autotable` `5`
- **Testing & Quality**: Vitest `5`, React Testing Library (`jsdom`), Playwright (`@playwright/test`), ESLint, Prettier

## Getting Started

### Prerequisites

- **Node.js**: `>= 20` recommended (developed and verified with `v26.7.0`)
- **npm**: `>= 10` (uses checked-in `package-lock.json`; do not mix package managers)
- For end-to-end Playwright browser tests: Google Chrome or Playwright Chromium (`npx playwright install chromium`)

### Installation

```bash
npm install
```

### Environment Configuration

No database credentials, API keys, or `.env` files are required for local educational operation (`ADR-005` uses browser `localStorage` + JSON import/export). Keep any optional environment overrides in gitignored `.env*.local` files if extending with server storage later.

### Local Development

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Verification & Quality Commands

| Command                | Purpose                                                                                 |
| ---------------------- | --------------------------------------------------------------------------------------- |
| `npm run format:check` | Verify code formatting with Prettier                                                    |
| `npm run format`       | Format workspace files with Prettier                                                    |
| `npm run typecheck`    | Generate Next.js route types and run strict TypeScript (`next typegen && tsc --noEmit`) |
| `npm run lint`         | Run ESLint (`eslint-config-next` + Prettier config)                                     |
| `npm run test`         | Run Vitest pure domain, persistence, PDF binary, and RTL integration tests              |
| `npm run build`        | Build production Next.js App Router bundle                                              |
| `npm run start`        | Serve built production bundle locally (`npx next start`)                                |
| `npm run test:e2e`     | Run Playwright desktop (`1280x800`) and mobile (`375x812`) E2E suites                   |

## Production Deployment

1. Install dependencies cleanly:
   ```bash
   npm ci
   ```
2. Run full verification gates:
   ```bash
   npm run format:check && npm run typecheck && npm run lint && npm run test && npm run build
   ```
3. Start the production server (for self-hosted Node environments, Docker containers, or standard Next.js hosting platforms such as Vercel):
   ```bash
   npm run start
   ```

All pages prerender as static/client App Router bundles cleanly with zero external font network fetches or backend database dependencies required at runtime.

## Architecture & Project Documentation

- [CONTEXT.md](CONTEXT.md) — Complete checkpoint history, architectural overview, and implementation inventory
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) — Module layout and core data flow
- [docs/DECISIONS.md](docs/DECISIONS.md) — Architecture Decision Records (`ADR-001` through `ADR-011`)
- [docs/AVIATION_DATA_POLICY.md](docs/AVIATION_DATA_POLICY.md) — Aviation safety, source traceability, and fictional data policy
- [docs/TESTING.md](docs/TESTING.md) — Multi-layer test matrix and browser checklist
- [docs/PROJECT_PLAN.md](docs/PROJECT_PLAN.md) — Incremental development roadmap (Phases 0–12)
