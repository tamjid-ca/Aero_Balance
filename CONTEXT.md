# AeroBalance – Project Context

## 1. Project Overview

- **Project name**: AeroBalance – Aircraft Weight & Balance Simulator
- **Description**: Interactive, educational web application demonstrating how passengers, baggage, cargo, and fuel loads affect an aircraft's total weight, total moment, center of gravity (CG), and CG envelope status.
- **Primary objectives**:
  - Teach pilots, student pilots, flight instructors, ground handlers, and aviation learners how aircraft weight and balance works using live calculations, 2D loading layouts, polygonal CG envelope visualization, scenario comparisons, and printable educational PDF reports.
  - Keep pure mathematical and aviation-domain logic strictly independent of React UI, persistence, and PDF templates.
- **Application limitations**:
  - Strictly an **educational simulator**, not an operational flight-release, dispatch, or airworthiness tool.
  - Never invent real-world aircraft POH/AFM limits, station arms, fuel weights, or CG envelopes.
  - All bundled example aircraft data must be fictional, synthetic, and prominently labeled as demonstration data.
  - Real aircraft operating data entered by users must include traceable `SourceReference` metadata and still carry an educational non-certification disclaimer.
- **Current project status**: Phase 9 (PDF reporting) completed; ready for Phase 10.

## 2. Technology Stack

- **Framework**: Next.js `16.5.3` (App Router, Turbopack, `cacheComponents: true`)
- **Language**: TypeScript `5.9.3` (`strict: true`, `next typegen && tsc --noEmit`)
- **Styling**: Tailwind CSS `4.3.3` + `@tailwindcss/turbopack 4.3.3` + `tw-animate-css 1.5.0`
- **UI component library**: shadcn/ui (`radix-nova`, `shadcn 4.24.1`, `radix-ui 1.9.1`) + `lucide-react 1.94.0`
- **Forms & validation**: React Hook Form `7.93.0` + Zod `4.6.7` + `@hookform/resolvers 7.0.22`
- **Charting library**: Recharts `3.11.3` (`ScatterChart` + `Polygon` + `ReferenceLine` + `ResponsiveContainer`)
- **Interactive visualization**: Custom 2D SVG aircraft loading layout (Phase 6); 3D (Three.js / React Three Fiber) deferred unless post-MVP value is justified
- **Testing framework**: Vitest `5.1.2` (`vitest.config.mts` + `@vitejs/plugin-react 6.3.1`) + React Testing Library `16.3.3` (`@testing-library/jest-dom 8.0.0`, `@testing-library/user-event 14.6.15`, `jsdom 31.3.0`); Playwright (`@playwright/test`) planned for E2E verification
- **Linting & formatting**: ESLint `10.17.0` (`eslint-config-next 16.5.3` + `eslint-config-prettier 10.2.0`) + Prettier `3.10.3`
- **Package manager**: `npm` (`11.19.0`, `package-lock.json`)
- **Persistence strategy**: Local-first (`localStorage` + schema-validated JSON backup/restore via `AeroBalanceRepository` in `src/persistence/`; cloud DB/auth deferred unless required)
- **PDF reporting**: `jspdf 4.2.1` + `jspdf-autotable 5.0.9` with decoupled `ReportDocumentModel` & vector CG chart (`src/reports/`, ADR-010)
- **Verified host runtime**: macOS `27.2.1` (`arm64`), `node v26.7.0`, `npm 11.19.0`, `git 2.54.0`

## 3. Architecture

- **Application architecture**: Layered modular architecture inside Next.js App Router (`src/`), keeping domain math, persistence, reporting, and UI cleanly separated (detailed in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)).
- **Implemented modules (Phases 1–9)**:
  - `src/domain/aircraft/` — Pure TypeScript aircraft models, Zod schemas, polygon area check, bundled fictional demo profile `AeroTrainer AT-400 (Fictional Demo)`, and Vitest suite
  - `src/domain/loading/` — Pure loading item & configuration types, Zod schemas, immutable operations, and Vitest suite
  - `src/domain/calculations/` — Pure calculation engine (`engine.ts`), unit compatibility & conversion helpers (`units.ts`), precision-safe display formatters (`formatters.ts`), typed calculation results & issues (`types.ts`), and Vitest suite
  - `src/domain/envelope/` — Pure polygonal CG envelope geometry (`geometry.ts`), independent four-state weight-limit & envelope evaluator (`evaluator.ts`), typed results (`types.ts`), exports (`index.ts`), and Vitest suite (`__tests__/envelope.test.ts`)
  - `src/domain/scenarios/` — Pure immutable scenario cloning, editing, comparison diffing, Zod schemas, fictional demo presets (`types.ts`, `schemas.ts`, `operations.ts`, `index.ts`), and Vitest suite (`__tests__/scenarios.test.ts`)
  - `src/persistence/` — Decoupled repository contract (`repository.ts`), `localStorage`/memory storage adapters (`storage-adapter.ts`), Zod persistence & quarantine schemas (`schemas.ts`), `LocalStorageAeroBalanceRepository` with JSON backup export/restore (`local-storage-repository.ts`), and Vitest suite (`__tests__/persistence.test.ts`)
  - `src/reports/` — Library-agnostic `ReportDocumentModel` mapper (`types.ts`, `report-model.ts`), multi-page vector `jsPDF` exporter (`pdf-exporter.ts`, `index.ts`), and Vitest suite (`__tests__/reports.test.ts`)
  - `src/app/` — App Router layout shell (`layout.tsx`, `globals.css`), dashboard (`page.tsx`), aircraft profiles (`aircraft/page.tsx`), calculator (`calculator/page.tsx`), CG envelope (`envelope/page.tsx`), 2D simulator (`simulator/page.tsx`), scenarios (`scenarios/page.tsx`), reports (`reports/page.tsx`), settings (`settings/page.tsx`), and guide (`guide/page.tsx`) — all 9 feature routes live
  - `src/components/providers/` — `AircraftProfileProvider`, `LoadingStateProvider`, `ScenarioProvider`, and `SettingsProvider` (SSR-safe async hydration, race-guarded auto-persistence, JSON backup import/export, and clean storage reset)
  - `src/components/aircraft/` — `AircraftWorkspace`, `AircraftProfileForm`, `ProfileDetailView`
  - `src/components/calculator/` — `CalculatorWorkspace`, `CalculationSummaryCards`, `EmptyBaselineCard`, `LoadingItemsEditor`, `StationBreakdownCard`, and RTL integration suite
  - `src/components/envelope/` — `CgEnvelopeChart` (Recharts `ScatterChart` + `Polygon`), `EvaluationDiagnostics`, `EnvelopeWorkspace`, and RTL integration suite
  - `src/components/simulator/` — Pure 2D longitudinal station/CG projection (`layout-geometry.ts`), interactive top-view SVG blueprint (`aircraft-diagram-2d.tsx`), `StationInspectorPanel`, `SimulatorWorkspace`, and Vitest unit + RTL integration tests
  - `src/components/scenarios/` — `ScenarioWorkspace`, `ScenarioEditorCard`, `ScenarioComparisonView`, shared evaluation badge helpers (`scenario-badges.ts`), and RTL integration tests
  - `src/components/reports/` — `ReportWorkspace`, `ReportPreview` (printable sheet + source switcher + precision sync), and RTL integration tests
  - `src/components/settings/` — `SettingsWorkspace` (preferences, storage bucket diagnostics, two-step clear storage, JSON backup export/import) and RTL persistence reload integration suite
  - `src/components/dashboard/` — `DashboardOverview` (live telemetry, live Recharts CG envelope plot, four-state evaluation panel, and recent loading scenarios)
  - `src/components/layout/` — Responsive deep-navy desktop sidebar, mobile `Sheet` drawer (`app-shell.tsx`), shared active route list (`nav-links.tsx`, `nav-icons.tsx`)
  - `src/components/common/` — `DecimalInput`, `EducationalNoticeBanner`, `StatusIndicator`, `PageHeader`, `PhasePlaceholderCard`
  - `src/components/ui/` — shadcn/ui primitives (`alert`, `badge`, `button`, `card`, `checkbox`, `input`, `label`, `select`, `separator`, `sheet`, `textarea`)
  - `src/lib/` — Navigation registry (`navigation.ts`) and class helper (`utils.ts`)
- **Planned modules (Phase 10)**:
  - `e2e/` (`@playwright/test`) + production setup/deployment `README.md` + final QA, security, dependency, and accessibility review (Phase 10)
- **Important data structures implemented**:
  - `src/domain/aircraft/types.ts`: `MeasurementUnits`, `DataClassification`, `DataValidationStatus`, `SourceReference`, `LoadingStation`, `WeightLimits`, `CgEnvelopeDefinition`, `AircraftProfile`
  - `src/domain/loading/types.ts`: `LoadingItem`, `LoadingConfiguration`, `SupportedOrFutureWeightUnit`, `SupportedOrFutureArmUnit`
  - `src/domain/calculations/types.ts`: `CalculationStatus`, `CalculationIssue`, `EmptyAircraftInput`, `ItemCalculationResult`, `StationSubtotalResult`, `WeightAndBalanceResult`, `LoadingDeltaResult`
  - `src/domain/envelope/types.ts`: `ENVELOPE_EPSILON`, `EnvelopePoint`, `PolygonContainmentResult`, `WeightLimitItemCheck`, `SingleEnvelopeCheckResult`, `EvaluationReason`, `LoadingEvaluationResult`
  - `src/domain/scenarios/types.ts`: `ScenarioBaselineOverride`, `LoadingScenario`, `ScenarioEvaluationSnapshot`, `ScenarioStationDelta`, `ScenarioComparisonStatusDiff`, `ScenarioComparisonEntry`, `ScenarioComparisonResult`
  - `src/persistence/types.ts`: `PERSISTENCE_SCHEMA_VERSION`, `STORAGE_KEYS`, `SimulatorSettings`, `PersistedProfilesState`, `PersistedWorkbenchState`, `PersistedScenariosState`, `AeroBalanceBackupBundle`, `StorageLoadResult`, `StorageSaveResult`, `BackupImportResult`, `StorageUsageSummary`
  - `src/reports/types.ts`: `ReportSourceSelection`, `ReportLoadingRow`, `ReportWeightLimitRow`, `ReportEnvelopePlotData`, `ReportDocumentModel`
- **Calculation, envelope & scenario engine location**: `src/domain/calculations/`, `src/domain/envelope/`, and `src/domain/scenarios/` (100% pure TypeScript, zero UI/storage dependencies).
- **Persistence architecture**: Decoupled repository pattern (`src/persistence/`), isolated from `src/domain/` and consuming domain Zod schemas strictly for read/import validation.
- **Key implementation choices**: See [docs/DECISIONS.md](docs/DECISIONS.md) (ADR-001 through ADR-010).

## 4. Development Rules

Defined permanently in [.agents/rules/aerobalance-project-rules.md](.agents/rules/aerobalance-project-rules.md) and detailed in [docs/AVIATION_DATA_POLICY.md](docs/AVIATION_DATA_POLICY.md):

- **Coding conventions**: TypeScript `strict: true`; `kebab-case` file names (except Next.js special files), `PascalCase` components/types, `camelCase` functions/vars; small single-purpose helpers; zero unnecessary dependencies.
- **Architectural restrictions**: Zero React/DOM/Next.js/storage imports inside `src/domain/`; never hardcode calculation numbers in UI components; keep persistence adapters separate from domain logic.
- **Aviation-data restrictions**: Never fabricate real aircraft POH/AFM limits, arms, fuel quantities, or CG envelopes; mark demo profiles explicitly (`demonstration`); require `SourceReference` for user-entered aircraft limits; never extrapolate CG polygons; never return a compliant status when limits/envelope data are missing.
- **Testing requirements**: Independent Vitest coverage for all calculation and envelope edge cases (empty load, zero total weight, negative arms, fractions, large numbers, floating-point precision, invalid inputs, boundary vertices/edges, missing data); Playwright E2E and accessibility checks for UI phases.
- **Security requirements**: Zod validation on client and server boundaries; no secrets/tokens in source code or `CONTEXT.md`; `.env*` ignored in Git.
- **UI/UX rules**: Deep-navy/light-neutral/cyan-blue aviation dashboard palette; semantic HTML, keyboard navigation, `>= 44px` touch targets, and icon+text+color status badges (never color alone).

## 5. Installed Antigravity Customizations

- **Relevant built-in skills**: `agy-customizations`, `antigravity-guide`, `conversations`, `run-workflow`, `swarm_monitor`, `swarm_pane`
- **Global plugins discovered**: `ponytail` (observed in `~/.gemini/config/plugins/ponytail`; reading `~/.gemini/config/import_manifest.json` is restricted by sandbox permissions and was not bypassed)
- **Custom project skills (created in Phase 0)**:
  - [.agents/skills/aerobalance-checkpoint-workflow/SKILL.md](.agents/skills/aerobalance-checkpoint-workflow/SKILL.md)
  - [.agents/skills/aerobalance-aviation-domain/SKILL.md](.agents/skills/aerobalance-aviation-domain/SKILL.md)
  - [.agents/skills/aerobalance-calculation-engine/SKILL.md](.agents/skills/aerobalance-calculation-engine/SKILL.md)
- **Project rules (created in Phase 0)**:
  - [.agents/rules/aerobalance-project-rules.md](.agents/rules/aerobalance-project-rules.md)
- **MCP servers**: None active in the current session toolset. Recommended only if needed later (`@playwright/test` will be installed locally via npm rather than requiring an external Playwright MCP server; built-in `search_web` handles docs lookup; `git` CLI handles version control).

## 6. Current Development Position

- **Current phase**: PHASE 9 – PDF reporting
- **Current checkpoint**: PHASE 9
- **Checkpoint status**: Completed
- **Last completed checkpoint**: PHASE 9 – PDF reporting
- **Next checkpoint**: PHASE 10 – Complete QA, security, and release preparation
- **Current objective**: Completed library-agnostic report model mapping (`src/reports/report-model.ts`), multi-page vector PDF generation (`jspdf 4.2.1` + `jspdf-autotable 5.0.9`), and `/reports` live preview and PDF/print export; ready for final QA, browser E2E testing, accessibility/security review, and release documentation in Phase 10.

## 7. Completed Work

### PHASE 0 – Project discovery and development foundation
- **Date**: 2026-12-17
- **Objective**: Inspect workspace, Git state, environment, and Antigravity customizations; establish architecture, roadmap, policies, custom skills, project rules, and initial `CONTEXT.md`.
- **Verification result**: All Phase 0 checks passed (committed on `main` as `a2537e7`).

### PHASE 1 – Project scaffold and design system
- **Date**: 2026-12-17
- **Objective**: Scaffold Next.js App Router with strict TypeScript, Tailwind CSS v4, shadcn/ui, ESLint, Prettier, Vitest baseline, aviation design tokens, responsive desktop/mobile navigation shell, educational notice banner, and dashboard skeleton.
- **Verification result**: Format, typecheck, lint, Vitest (2/2), Next.js production build, and HTTP `200` checks across all 9 routes passed.

### PHASE 2 – Aircraft profiles and configuration
- **Date**: 2026-12-17
- **Objective**: Design aircraft profile models and Zod schemas, define stations, empty arm/moment input modes, weight limits, polygonal CG envelopes, source metadata, a clearly labeled fictional demo profile, and interactive creation/editing screens on `/aircraft`.
- **Verification result**: Format, typecheck, lint, Vitest (13/13), Next.js production build, and HTTP `200` checks on `/` and `/aircraft` passed.

### PHASE 3 – Calculation engine
- **Date**: 2026-12-17
- **Objective**: Implement pure, UI-independent loading item models, weight/moment/CG calculations, unit consistency checks, safe zero/invalid weight handling, precision-preserving display formatters, item change delta calculation, and comprehensive Vitest unit tests.
- **Verification result**: Domain isolation, format, typecheck, lint, Vitest (29/29), and Next.js production build passed.

### PHASE 4 – Weight and balance calculator interface
- **Date**: 2026-12-17
- **Objective**: Build the interactive `/calculator` interface wired directly to `calculateWeightAndBalance`, support aircraft selection, editable empty baseline overrides, loading item management, live totals and zero-fuel breakdown, resets, inline error handling, and live Dashboard telemetry.
- **Verification result**: Format, typecheck, lint, Vitest (32/32), Next.js production build, and HTTP `200` checks on `/` and `/calculator` passed.

### PHASE 5 – CG envelope and validation
- **Date**: 2026-12-17
- **Objective**: Implement polygonal CG envelope validation and independent weight-limit checks, build Recharts CG envelope plotting and exceedance/missing-data diagnostics, and wire live validation across `/envelope`, `/calculator`, and Dashboard `/`.
- **Verification result**: Domain isolation check, format, typecheck, lint, Vitest (43/43), Next.js production build, and HTTP `200` checks on `/`, `/calculator`, and `/envelope` passed.

### PHASE 6 – Interactive loading simulator
- **Date**: 2026-12-17
- **Objective**: Build the 2D interactive aircraft loading layout on `/simulator`, visually representing fuselage bays, seats, baggage, cargo, and wing fuel tanks along the longitudinal datum axis with synchronized drag-and-drop and accessible keyboard/select reassignment controls.
- **Verification result**: Domain isolation check, format, typecheck, lint, Vitest (49/49), Next.js production build, and HTTP `200` checks on `/`, `/calculator`, `/envelope`, and `/simulator` passed (committed alongside Phases 1–6 in `cdbab78`).

### PHASE 7 – Scenario management and comparison
- **Date**: 2026-12-18
- **Objective**: Build scenario management and side-by-side multi-scenario comparison on `/scenarios` backed by pure scenario operations and comparison logic under `src/domain/scenarios/`, plus recent scenario quick-loading on Dashboard `/`.
- **Verification result**: Domain isolation check, format, typecheck, lint, Vitest (57/57), Next.js production build, and HTTP `200` checks on `/`, `/calculator`, `/envelope`, `/simulator`, and `/scenarios` passed.

### PHASE 8 – Saving and persistence
- **Date**: 2026-12-18
- **Objective**: Design and implement decoupled local-first persistence (`src/persistence/`), wire SSR-safe async hydration and race-guarded auto-saving across app providers, and build the `/settings` workspace for unit/display preferences, storage health diagnostics, and schema-validated JSON backup export/import.
- **Verification result**: Domain isolation check, format, typecheck, lint, Vitest (65/65), Next.js production build, and HTTP `200` checks on `/`, `/calculator`, `/envelope`, `/simulator`, `/scenarios`, and `/settings` passed.

### PHASE 9 – PDF reporting
- **Date**: 2026-12-18
- **Objective**: Research compatible PDF libraries (ADR-007/ADR-010), design a pure report document mapper (`src/reports/`), generate printable & downloadable multi-page educational PDF reports with vector CG envelope visualization and mandatory disclaimers, and wire `/reports`.
- **Files created**:
  - `src/reports/{types,report-model,pdf-exporter,index}.ts`
  - `src/reports/__tests__/reports.test.ts`
  - `src/components/reports/{report-preview,report-workspace}.tsx`
  - `src/components/reports/__tests__/report-workspace.test.tsx`
- **Files modified**:
  - `package.json`, `package-lock.json` (added `jspdf ^4.2.1`, `jspdf-autotable ^5.0.9`)
  - `src/app/reports/page.tsx` (renders `ReportWorkspace`)
  - `docs/DECISIONS.md` (added ADR-010), `docs/TESTING.md`, `CONTEXT.md`
- **Implemented features**:
  - `buildReportDocumentModel` mapping active workbench or scenario results strictly from `calculateWeightAndBalance` & `evaluateWeightAndBalance` into structured sections respecting `/settings` weight/CG decimal precision, traceable `SourceReference` metadata, and missing-envelope `"Unavailable"` safeguards.
  - `generateWeightBalancePdf` producing letter-size multi-page PDF documents with deep-navy masthead, prominent demo/educational notices, loading breakdown `autoTable` (`showHead: "everyPage"`), vector CG envelope plot (`moveTo`/`lineTo`/`close`/`fillStroke`, calibrated axes, MTOW line, ZFW & operating markers, or explicit unavailable notice), four-state validation summary, weight limits table, diagnostic findings, and running page `X of Y` footers on every page.
  - `downloadReportPdf` using `application/pdf` Blob URLs with automatic `datauristring` fallback for restricted environments.
  - `/reports` interactive `ReportWorkspace` + `ReportPreview` supporting source switching (Active Workbench vs any saved scenario), optional custom title override, `Download PDF Report`, and `Print Report View` (`window.print()`).
- **Important decisions**:
  - Selected `jsPDF` + functional `autoTable(doc, ...)` over `@react-pdf/renderer` (ADR-010) to avoid React 19 custom reconciler coupling, support crisp vector CG polygons cleanly, and enable binary `%PDF-1.` + multi-page verification inside Vitest Node tests.
  - Added ASCII/WinAnsi typography normalization (`toPdfSafeText`) so Helvetica built-in PDF fonts render em-dashes, multiplication signs, and spaces predictably across PDF viewers, plus static prerender fallback date inside `ReportWorkspace` for Next 16 `cacheComponents: true` compliance.
- **Verification performed**:
  - Domain isolation check across `src/domain/` confirming zero React, Next.js, DOM, storage, or PDF library imports
  - `npm run format:check`, `npm run typecheck`, `npm run lint`, `npm run test` (`70` passing tests across `16` test files, including `3` report/binary PDF tests and `2` RTL `ReportWorkspace` integration tests)
  - `npm run build` (Next.js 16.5.3 Turbopack production build across all 12 static routes, run outside sandbox)
  - `next start -p 3100` HTTP smoke check confirming HTTP `200` on all 9 app routes (`/`, `/aircraft`, `/calculator`, `/envelope`, `/simulator`, `/scenarios`, `/reports`, `/settings`, `/guide`) (run outside sandbox)
- **Verification result**: All static checks, unit/component tests (70/70), production build, and HTTP route checks passed after final edits. Real headless browser E2E testing (Playwright) moves into active execution in Phase 10.

## 8. Current Implementation State

- **Implemented functionality**:
  - App Router shell, design system, 9 route views, educational notice banner, accessible status indicators.
  - Pure aircraft domain types, Zod schemas, fictional demonstration profile (`AeroTrainer AT-400`), and interactive `/aircraft` profile manager.
  - Pure loading item domain & immutable operations (`src/domain/loading/`).
  - Pure W&B calculation engine (`src/domain/calculations/`).
  - Pure polygonal CG envelope & four-state evaluation engine (`src/domain/envelope/`) + Recharts plot (`CgEnvelopeChart`) + diagnostics (`EvaluationDiagnostics`).
  - Interactive 2D aircraft loading simulator (`src/components/simulator/`, `/simulator`) synced live with `LoadingStateProvider`.
  - Pure scenario management & comparison engine (`src/domain/scenarios/`) + `/scenarios` workspace & Dashboard recent scenarios integration.
  - Decoupled local-first persistence (`src/persistence/`), cross-reload provider hydration, JSON backup export/restore, and `/settings` workspace.
  - Pure report model builder & multi-page vector PDF exporter (`src/reports/`) + `/reports` preview & download workspace.
  - All 9 application screens live: `/`, `/aircraft`, `/calculator`, `/envelope`, `/simulator`, `/scenarios`, `/reports`, `/settings`, `/guide`.
- **Incomplete functionality**: Full Playwright E2E suite, comprehensive accessibility/security/dependency QA audit, and installation/deployment `README.md` (Phase 10).
- **Existing UI screens**: All 9 planned screens (`/`, `/aircraft`, `/calculator`, `/envelope`, `/simulator`, `/scenarios`, `/reports`, `/settings`, `/guide`) live and prerendered cleanly.
- **Existing API functionality**: None required (client-first educational architecture per ADR-005).
- **Existing calculations**: Calculation, polygonal CG envelope evaluation, and scenario comparison engines live in `src/domain/calculations/`, `src/domain/envelope/`, and `src/domain/scenarios/`.
- **Existing data models**: Aircraft, loading, calculation, envelope evaluation, and scenario models under `src/domain/`; persistence contracts under `src/persistence/`; report document contracts under `src/reports/`.
- **Existing tests**: 70 passing Vitest tests across 16 files (pure domain tests, persistence tests, report/binary PDF tests, simulator geometry tests, and RTL integration tests).

## 9. Technical Decisions

- **ADR-001 to ADR-010**: Documented in [docs/DECISIONS.md](docs/DECISIONS.md).
- **Phase 2–9 Implementation Choices**:
  - `DecimalInput` safe numeric entry and `SourceReference` enforcement for documented user limits.
  - Neumaier compensated summation, `-0` normalization, grouped `stationTotals`, and presentation-only `formatters.ts`.
  - Per-profile `LoadingStateProvider` with non-destructive empty-baseline simulation overrides, live envelope evaluation, and atomic `loadConfigurationForProfile` snapshot restore.
  - Recharts `ScatterChart` + `<Polygon>` for exact polygonal CG boundary visualization, `useSyncExternalStore` client mount guard for Next 16 `cacheComponents` prerender safety, and perpendicular-distance `EPSILON = 1e-9` boundary tolerance.
  - Proportional 2D SVG projection (`buildSimulatorProjection`) with horizontal station clustering and mirrored wing fuel display, paired with keyboard/dropdown station reassignment alongside HTML5 drag-and-drop (deferring Three.js post-MVP).
  - Pure scenario cloning and strict same-profile/same-unit comparison diffing in `src/domain/scenarios/`, avoiding cross-datum arithmetic while allowing side-by-side status awareness.
  - Partitioned async `localStorage` persistence (`AeroBalanceRepository`) with schema-version envelopes, per-record Zod quarantine, race-guarded `hasUserMutatedRef` writes, and downloadable/pasted JSON backup validation.
  - Decoupled `ReportDocumentModel` + `jsPDF 4.2.1` + functional `jspdf-autotable 5.0.9` with native vector CG polygon plotting, WinAnsi text normalization, and prerender-safe timestamp handling (ADR-010).

## 10. Known Issues and Risks

- **Sandbox Loopback Socket Restriction**: `npm run build` (Turbopack child processes) and local `next start` / `next dev` probes require `BypassSandbox: true`; `format:check`, `typecheck`, `lint`, `test`, and `npm install --cache /tmp/npm-cache` work inside the sandbox.
- **Phases 7–9 Uncommitted Changes**: Working tree holds uncommitted Phases 7–9 changes on top of commit `cdbab78`.
- **Headless Browser Verification Pending (Phase 10 target)**: `@playwright/test` has not been installed or run against real desktop (`1280x800+`) and mobile (`375x812`) browser viewports yet; Phase 10 must install/run Playwright E2E workflows covering real reloads, responsive navigation, simulator drag/select, scenario comparison, and PDF downloads, plus review dependency audit (`npm audit`), accessibility, and `README.md` setup/deployment instructions.

## 11. User Decisions and Requirements

- **Educational-Only Scope**: Strictly educational simulator; fictional demo data clearly labeled; real aircraft data requires traceable `SourceReference` and never fabricated limits.
- **Core Math**: `Moment = Weight * Arm`, `Total Weight = Empty Weight + Sum(Additional Load Weights)`, `Total Moment = Empty Moment + Sum(Additional Load Moments)`, `CG = Total Moment / Total Weight`.
- **Units**: MVP uses `lb` and `in` (with future `kg` and `mm` possibility); prevent mixed units; support negative arms cleanly.
- **Target Stack**: Next.js App Router, TypeScript strict mode, Tailwind CSS, shadcn/ui, Lucide icons, React Hook Form, Zod, Recharts, 2D aircraft layout first, Vitest + RTL + Playwright, ESLint + Prettier, PDF report generation.
- **Checkpoint Protocol**: Strict one-checkpoint-per-session execution driven by `CONTEXT.md` and resumed via `Continue from CONTEXT.md`.

## 12. Open Questions

### Blocking Questions
- None. Phase 10 (`Complete QA, security, and release preparation`) is ready to start immediately upon `Continue from CONTEXT.md`.

### Non-Blocking Questions
- Confirm post-MVP if optional cloud persistence / database sync or metric (`kg`/`mm`) UI toggle will be wanted beyond the MVP scope.

### Optional Future Suggestions
- Install Playwright Chromium cleanly (if local browser binaries aren't cached yet, ask/use approved network permission if needed) during Phase 10 to verify live desktop & mobile E2E workflows.

## 13. Next Action

- **Next checkpoint ID**: PHASE 10 – Complete QA, security, and release preparation
- **Objective**: Conduct thorough end-to-end verification and release readiness across architecture, calculations, aviation data safety, forms/validation, responsiveness, accessibility, security (`npm audit`), performance, Playwright E2E browser workflows, unit/integration suites, lint/typecheck/production build, and create production installation/configuration/deployment documentation (`README.md`).
- **Starting files or modules**:
  - `e2e/` & `playwright.config.ts` (`@playwright/test` setup and `test:e2e` script)
  - Full codebase review across `src/domain/`, `src/persistence/`, `src/reports/`, `src/components/`, and `src/app/`
  - `README.md`, `docs/TESTING.md`, `docs/PROJECT_PLAN.md`, `docs/ARCHITECTURE.md` (final documentation sync)
- **Prerequisites**:
  - Read `aerobalance-checkpoint-workflow`, `aerobalance-aviation-domain`, and `aerobalance-calculation-engine` skills and `.agents/rules/aerobalance-project-rules.md`.
  - Verify critical bug fixes without regressions across existing 70 Vitest tests.
- **Acceptance criteria**:
  - All important calculations, envelope validation, scenario comparisons, persistence, and PDF report outputs remain verified with zero unresolved critical or high-severity issues.
  - Critical workflows pass end-to-end Playwright browser tests on desktop (`1280x800`) and mobile (`375x812`) viewports with accessibility/keyboard navigation verified.
  - Security/dependency audit (`npm audit`), ESLint, Prettier, `next typegen && tsc --noEmit`, Vitest, and `npm run build` pass.
  - Educational limitations remain visible across UI and reports; `README.md` documents install, configure, run, test, and deployment procedures cleanly.
- **Known dependencies**: `@playwright/test` (to be added in Phase 10).

## 14. Change History

- **2026-12-17 (PHASE 0)**: Initialized repository foundation, rules, custom skills, docs, and `CONTEXT.md` (committed as `a2537e7`).
- **2026-12-17 (PHASE 1)**: Scaffolded Next.js `16.5.3` App Router with strict TypeScript `5.9.3`, Tailwind CSS `4.3.3`, shadcn/ui, ESLint, Prettier, Vitest, aviation dashboard shell, educational notice banner, and 9 navigation routes.
- **2026-12-17 (PHASE 2)**: Implemented pure `src/domain/aircraft/` models and Zod schemas, bundled fictional `AeroTrainer AT-400 (Fictional Demo)` profile, built interactive `/aircraft` creation/editing/selector UI with `react-hook-form`, wired `AircraftProfileProvider` across the shell and Dashboard, and added 11 aircraft domain unit tests.
- **2026-12-17 (PHASE 3)**: Implemented pure `src/domain/loading/` and `src/domain/calculations/` modules with 16 unit tests (29 total passing).
- **2026-12-17 (PHASE 4)**: Built interactive `/calculator` workspace, shared `LoadingStateProvider`, shared `DecimalInput`, live Dashboard telemetry, and React Testing Library integration tests (32 total tests passing).
- **2026-12-17 (PHASE 5)**: Implemented pure polygonal CG envelope & four-state evaluation engine (`src/domain/envelope/`), Recharts CG envelope plotting (`CgEnvelopeChart`), diagnostics breakdown across `/envelope`, `/calculator`, and Dashboard `/`, and 11 new tests (43 total passing).
- **2026-12-17 (PHASE 6)**: Built the 2D interactive aircraft loading simulator (`src/components/simulator/`, `/simulator`) with proportional SVG station projection, wing fuel mirrors, drag-and-drop and keyboard/select station loading controls synced live with `LoadingStateProvider`, compact Recharts envelope plot, diagnostics, and 6 new tests (49 total passing; Phases 1–6 committed in `cdbab78`).
- **2026-12-18 (PHASE 7)**: Implemented pure immutable scenario management & comparison engine (`src/domain/scenarios/`), `ScenarioProvider`, `/scenarios` comparison workspace, Dashboard recent scenarios card, and 8 new tests (57 total passing).
- **2026-12-18 (PHASE 8)**: Implemented decoupled `LocalStorageAeroBalanceRepository` (`src/persistence/`), Zod recovery & quarantine validators, SSR-safe async hydration across all providers, JSON backup export/restore, `/settings` workspace, and 8 new tests (65 total passing).
- **2026-12-18 (PHASE 9)**: Implemented `ReportDocumentModel` (`src/reports/`), multi-page vector `jsPDF` + `jspdf-autotable` exporter (ADR-010), interactive `/reports` preview & download workspace, and 5 new tests (70 total passing).
