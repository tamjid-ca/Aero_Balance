# AeroBalance – Project Plan

## 1. Product Overview

**AeroBalance** is a modern, interactive, educational aircraft weight-and-balance simulator built for pilots, trainee pilots, aviation students, flight instructors, aircraft ground-handling personnel, and aviation enthusiasts.

### Primary Objectives

- Demonstrate visually and mathematically how passengers, baggage, cargo, and fuel loads affect total weight, total moment, and longitudinal center of gravity (CG).
- Provide real-time loading calculations backed by a deterministic, UI-independent domain engine.
- Visualize weight-varying polygonal CG envelopes and separate mathematical calculation results from operational limit evaluations.
- Support scenario comparison, local persistence, and printable/downloadable educational PDF reports.

### Critical Product Limitation

AeroBalance is strictly an **educational simulator**, not an operational flight-release, dispatch, or airworthiness tool. All bundled example aircraft data must be fictional, synthetic, and explicitly marked as demonstration data.

## 2. Scope Summary

### MVP Scope (Phases 0–10)

- Measurement system: Pounds (`lb`) and inches (`in`) with moment in `lb-in`, structured to accommodate metric (`kg`, `mm`) in future releases.
- Responsive Next.js App Router web application (desktop, tablet, mobile).
- Fictional demonstration aircraft profiles plus user-entered documented profiles with source traceability.
- Interactive calculator and 2D aircraft loading layout simulator.
- Polygonal CG envelope visualization (Recharts) and strict 4-state evaluation.
- Multi-scenario management and side-by-side comparison.
- Local-first persistence (`localStorage` + JSON export/import).
- Educational PDF report generation.

### Future / Post-MVP Enhancements

- Metric (`kg` and `mm`) unit toggle and conversion workflows.
- Optional 3D loading visualization (Three.js / React Three Fiber) only if it adds clear educational value beyond the 2D simulator.
- Optional cloud synchronization and authenticated user accounts (e.g., database backend) when needed.

## 3. Development Roadmap & Checkpoints

Development proceeds strictly **one checkpoint per session**, tracked in root `CONTEXT.md`.

| Phase | Title | Core Deliverables | Key Acceptance Criteria |
|---|---|---|---|
| **Phase 0** | Project Discovery & Development Foundation | Workspace/env audit, `.agents/` rules & skills, `docs/`, initial `CONTEXT.md` | Architecture & roadmap documented; checkpoint workflow active; Phase 1 defined |
| **Phase 1** | Project Scaffold & Design System | Next.js App Router, strict TypeScript, Tailwind CSS, shadcn/ui, ESLint/Prettier, shell & nav skeleton | App starts; responsive shell works on desktop/mobile; lint & typecheck pass |
| **Phase 2** | Aircraft Profiles & Configuration | Aircraft/station/limit/envelope schemas (Zod), profile CRUD screens, `SourceReference`, fictional demo profile | Profiles create/edit/validate; demo data clearly flagged; source metadata stored |
| **Phase 3** | Calculation Engine | Pure math functions (moment, total weight/moment, CG, unit safety, formatting) + Vitest suite | Pure engine independent of UI; all edge cases tested; no `NaN`/`Infinity` leaks |
| **Phase 4** | Weight & Balance Calculator Interface | Interactive calculator wired to calculation engine, station loading items, live updates, reset, validation | Immediate real-time updates; safe error handling; responsive mobile/desktop UX |
| **Phase 5** | CG Envelope & Validation | Polygonal CG validator, weight-limit checks, Recharts envelope plot, 4-state status feedback | Accurate CG plotting; missing data never passes compliance; clear out-of-limit reasons |
| **Phase 6** | Interactive Loading Simulator | 2D aircraft layout (seats, baggage, cargo, fuel), interactive placement/drag-and-drop, live sync | Visual state stays 100% synced with station data and calculations; responsive |
| **Phase 7** | Scenario Management & Comparison | Create/duplicate/edit scenarios, multi-scenario weight/moment/CG/status comparison | Scenarios isolated immutably; diffs computed via domain engine |
| **Phase 8** | Saving & Persistence | Decoupled repository adapter (`localStorage` + schema validation/recovery) for profiles & scenarios | Accurate save/restore; invalid/stale stored data handled safely |
| **Phase 9** | PDF Reporting | Library evaluation, multi-page educational PDF generator with table, envelope, source metadata, disclaimer | Output matches engine calculations; consistent formatting; explicit demo/non-flight notice |
| **Phase 10** | QA, Security & Release Preparation | Full architecture/security/a11y/perf audit, unit/component/E2E Playwright suite, prod build, setup/deploy docs | Critical flows E2E-tested; zero unresolved high-severity bugs; clean production build |
| **Phase 11** | Metric Units, Global Precision, Beginner Tooltips & Full shadcn/ui Shell | Dual `lb/in` & `kg/mm` support, global rounding preferences, plain-English glossary tooltips & hover cards, shadcn `Sidebar`/`DropdownMenu`/`Skeleton`/`Calendar` `DatePicker`/Typography | Live `lb <-> kg` and precision updates without rounding drift; E2E and Vitest suites green |
| **Phase 12 (Optional)** | 3D Loading Simulator Visualization | React Three Fiber / Three.js optional 3D cabin/CG visualization complementing 2D simulator | Zero distortion of underlying station/calculation engine data; accessible toggle & fallback |
