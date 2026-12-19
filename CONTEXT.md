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
- **Current project status**: Phase 8 (Saving and persistence) completed; ready for Phase 9.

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
- **PDF reporting**: To be selected in Phase 9 after verifying React/Next.js/Node 26 compatibility (`@react-pdf/renderer`, `jspdf`, or print-to-PDF evaluation)
- **Verified host runtime**: macOS `27.2.1` (`arm64`), `node v26.7.0`, `npm 11.19.0`, `git 2.54.0`

## 3. Architecture

- **Application architecture**: Layered modular architecture inside Next.js App Router (`src/`), keeping domain math, persistence, reporting, and UI cleanly separated (detailed in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)).
- **Implemented modules (Phases 1–8)**:
  - `src/domain/aircraft/` — Pure TypeScript aircraft models, Zod schemas, polygon area check, bundled fictional demo profile `AeroTrainer AT-400 (Fictional Demo)`, and Vitest suite
  - `src/domain/loading/` — Pure loading item & configuration types, Zod schemas, immutable operations, and Vitest suite
  - `src/domain/calculations/` — Pure calculation engine (`engine.ts`), unit compatibility & conversion helpers (`units.ts`), precision-safe display formatters (`formatters.ts`), typed calculation results & issues (`types.ts`), and Vitest suite
  - `src/domain/envelope/` — Pure polygonal CG envelope geometry (`geometry.ts`), independent four-state weight-limit & envelope evaluator (`evaluator.ts`), typed results (`types.ts`), exports (`index.ts`), and Vitest suite (`__tests__/envelope.test.ts`)
  - `src/domain/scenarios/` — Pure immutable scenario cloning, editing, comparison diffing, Zod schemas, fictional demo presets (`types.ts`, `schemas.ts`, `operations.ts`, `index.ts`), and Vitest suite (`__tests__/scenarios.test.ts`)
  - `src/persistence/` — Decoupled repository contract (`repository.ts`), `localStorage`/memory storage adapters (`storage-adapter.ts`), Zod persistence & quarantine schemas (`schemas.ts`), `LocalStorageAeroBalanceRepository` with JSON backup export/restore (`local-storage-repository.ts`), and Vitest suite (`__tests__/persistence.test.ts`)
  - `src/app/` — App Router layout shell (`layout.tsx`, `globals.css`), dashboard (`page.tsx`), aircraft profiles (`aircraft/page.tsx`), calculator (`calculator/page.tsx`), CG envelope (`envelope/page.tsx`), 2D simulator (`simulator/page.tsx`), scenarios (`scenarios/page.tsx`), settings (`settings/page.tsx`), guide (`guide/page.tsx`), and Phase 9 reports placeholder
  - `src/components/providers/` — `AircraftProfileProvider`, `LoadingStateProvider`, `ScenarioProvider`, and `SettingsProvider` (SSR-safe async hydration, race-guarded auto-persistence, JSON backup import/export, and clean storage reset)
  - `src/components/aircraft/` — `AircraftWorkspace`, `AircraftProfileForm`, `ProfileDetailView`
  - `src/components/calculator/` — `CalculatorWorkspace`, `CalculationSummaryCards`, `EmptyBaselineCard`, `LoadingItemsEditor`, `StationBreakdownCard`, and RTL integration suite
  - `src/components/envelope/` — `CgEnvelopeChart` (Recharts `ScatterChart` + `Polygon`), `EvaluationDiagnostics`, `EnvelopeWorkspace`, and RTL integration suite
  - `src/components/simulator/` — Pure 2D longitudinal station/CG projection (`layout-geometry.ts`), interactive top-view SVG blueprint (`aircraft-diagram-2d.tsx`), `StationInspectorPanel`, `SimulatorWorkspace`, and Vitest unit + RTL integration tests
  - `src/components/scenarios/` — `ScenarioWorkspace`, `ScenarioEditorCard`, `ScenarioComparisonView`, shared evaluation badge helpers (`scenario-badges.ts`), and RTL integration tests
  - `src/components/settings/` — `SettingsWorkspace` (preferences, storage bucket diagnostics, two-step clear storage, JSON backup export/import) and RTL persistence reload integration suite
  - `src/components/dashboard/` — `DashboardOverview` (live telemetry, live Recharts CG envelope plot, four-state evaluation panel, and recent loading scenarios)
  - `src/components/layout/` — Responsive deep-navy desktop sidebar, mobile `Sheet` drawer (`app-shell.tsx`), shared active route list (`nav-links.tsx`, `nav-icons.tsx`)
  - `src/components/common/` — `DecimalInput`, `EducationalNoticeBanner`, `StatusIndicator`, `PageHeader`, `PhasePlaceholderCard`
  - `src/components/ui/` — shadcn/ui primitives (`alert`, `badge`, `button`, `card`, `checkbox`, `input`, `label`, `select`, `separator`, `sheet`, `textarea`)
  - `src/lib/` — Navigation registry (`navigation.ts`) and class helper (`utils.ts`)
- **Planned modules (Phase 9+)**:
  - `src/reports/` & `/reports` — Library-agnostic `ReportDocumentModel` and PDF exporter (Phase 9)
- **Important data structures implemented**:
  - `src/domain/aircraft/types.ts`: `MeasurementUnits`, `DataClassification`, `DataValidationStatus`, `SourceReference`, `LoadingStation`, `WeightLimits`, `CgEnvelopeDefinition`, `AircraftProfile`
  - `src/domain/loading/types.ts`: `LoadingItem`, `LoadingConfiguration`, `SupportedOrFutureWeightUnit`, `SupportedOrFutureArmUnit`
  - `src/domain/calculations/types.ts`: `CalculationStatus`, `CalculationIssue`, `EmptyAircraftInput`, `ItemCalculationResult`, `StationSubtotalResult`, `WeightAndBalanceResult`, `LoadingDeltaResult`
  - `src/domain/envelope/types.ts`: `ENVELOPE_EPSILON`, `EnvelopePoint`, `PolygonContainmentResult`, `WeightLimitItemCheck`, `SingleEnvelopeCheckResult`, `EvaluationReason`, `LoadingEvaluationResult`
  - `src/domain/scenarios/types.ts`: `ScenarioBaselineOverride`, `LoadingScenario`, `ScenarioEvaluationSnapshot`, `ScenarioStationDelta`, `ScenarioComparisonStatusDiff`, `ScenarioComparisonEntry`, `ScenarioComparisonResult`
  - `src/persistence/types.ts`: `PERSISTENCE_SCHEMA_VERSION`, `STORAGE_KEYS`, `SimulatorSettings`, `PersistedProfilesState`, `PersistedWorkbenchState`, `PersistedScenariosState`, `AeroBalanceBackupBundle`, `StorageLoadResult`, `StorageSaveResult`, `BackupImportResult`, `StorageUsageSummary`
- **Calculation, envelope & scenario engine location**: `src/domain/calculations/`, `src/domain/envelope/`, and `src/domain/scenarios/` (100% pure TypeScript, zero UI/storage dependencies).
- **Persistence architecture**: Decoupled repository pattern (`src/persistence/`), isolated from `src/domain/` and consuming domain Zod schemas strictly for read/import validation.
- **Key implementation choices**: See [docs/DECISIONS.md](docs/DECISIONS.md) (ADR-001 through ADR-009).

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

- **Current phase**: PHASE 8 – Saving and persistence
- **Current checkpoint**: PHASE 8
- **Checkpoint status**: Completed
- **Last completed checkpoint**: PHASE 8 – Saving and persistence
- **Next checkpoint**: PHASE 9 – PDF reporting
- **Current objective**: Completed decoupled local-first persistence (`src/persistence/`), SSR-safe client hydration and auto-saving across providers, schema-validated JSON backup export/restore, and the `/settings` workspace; ready to implement educational PDF weight-and-balance report generation in Phase 9.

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
- **Files created**:
  - `src/persistence/{types,schemas,storage-adapter,repository,local-storage-repository,index}.ts`
  - `src/persistence/__tests__/persistence.test.ts`
  - `src/components/providers/settings-provider.tsx`
  - `src/components/settings/settings-workspace.tsx`
  - `src/components/settings/__tests__/settings-workspace.test.tsx`
- **Files modified**:
  - `src/components/providers/{aircraft-profile-provider,loading-state-provider,scenario-provider}.tsx` (added optional `repository` injection, SSR-safe async `useEffect` hydration, mutation-gated persistence, recovery notices, replace/clear helpers)
  - `src/components/layout/app-shell.tsx` (mounted `SettingsProvider`)
  - `src/app/settings/page.tsx` (renders `SettingsWorkspace`)
  - `src/components/{calculator,envelope,simulator,scenarios}/__tests__/*.test.tsx` (`window.localStorage.clear()` added to `afterEach` for test isolation)
  - `docs/TESTING.md`, `CONTEXT.md`
- **Implemented features**:
  - `LocalStorageAeroBalanceRepository` implementing `AeroBalanceRepository` across 4 partitioned schema-versioned keys (`aerobalance.v1.{profiles,workbench,scenarios,settings}`) with `KeyValueStorageAdapter` (`window.localStorage` guard + `createMemoryStorageAdapter` fallback), transient `NaN` weight sanitization on save, per-record Zod quarantine (`validateProfileArrayWithQuarantine`, `validateScenarioArrayWithQuarantine`), quota-error detection, byte usage summary, and full JSON backup export/validation (`exportBackupJson`, `parseAndValidateBackupJson`).
  - SSR-safe provider hydration using async `Promise.then(...)` loading + `hasUserMutatedRef` race protection so browser reload preserves custom profiles, workbench sessions, scenarios, and preferences without overwriting stored data on mount or leaking SSR state.
  - `/settings` workspace supporting weight/CG precision preferences, default zero-fuel plot & clear-confirmation preferences, storage usage breakdown by bucket, inline recovery/corruption banners, two-step "Clear All Local Data" reset, downloadable JSON backup export (`Blob` with `data:` fallback), file upload / pasted JSON restore with strict Zod validation, and educational disclaimers on backups.
- **Important decisions**:
  - Partitioned browser storage into 4 independent versioned keys rather than one monolithic key so corruption in one slice never wipes unrelated valid aircraft profiles or scenarios, while still supporting unified backup JSON export/import.
  - Made `AeroBalanceRepository` methods async (`Promise<...>`) so providers hydrate cleanly via `useEffect` async callbacks without violating React 19 `react-hooks/set-state-in-effect` rules or server prerendering under Next 16 `cacheComponents: true`.
- **Verification performed**:
  - Domain isolation check across `src/domain/` confirming zero React, Next.js, DOM, or persistence imports
  - `npm run format:check`, `npm run typecheck`, `npm run lint`, `npm run test` (`65` passing tests across `14` test files, including `5` pure persistence unit tests and `3` RTL `SettingsWorkspace` reload/corruption/backup integration tests)
  - `npm run build` (Next.js 16.5.3 Turbopack production build across all 12 static routes, run outside sandbox)
  - `next start -p 3100` HTTP smoke check confirming HTTP `200` on `/`, `/calculator`, `/envelope`, `/simulator`, `/scenarios`, and `/settings` (run outside sandbox)
- **Verification result**: All static checks, unit/component tests (65/65), production build, and HTTP route checks passed after final edits. Real headless browser E2E testing (Playwright) remains pending until Phase 10.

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
  - Interactive `/aircraft`, `/calculator`, `/envelope`, `/simulator`, `/scenarios`, `/settings`, `/guide`, and live Dashboard (`/`).
- **Incomplete functionality**: PDF reporting (Phase 9) and Playwright E2E suite (Phase 10).
- **Existing UI screens**: `/`, `/aircraft`, `/calculator`, `/envelope`, `/simulator`, `/scenarios`, `/settings`, `/guide` (all live), plus `/reports` placeholder.
- **Existing API functionality**: None yet.
- **Existing calculations**: Calculation, polygonal CG envelope evaluation, and scenario comparison engines live in `src/domain/calculations/`, `src/domain/envelope/`, and `src/domain/scenarios/`.
- **Existing data models**: Aircraft, loading, calculation, envelope evaluation, and scenario models under `src/domain/`; storage and settings contracts under `src/persistence/`.
- **Existing tests**: 65 passing Vitest tests across 14 files (pure domain unit tests, persistence repository tests, simulator geometry tests, and RTL integration tests).

## 9. Technical Decisions

- **ADR-001 to ADR-009**: Documented in [docs/DECISIONS.md](docs/DECISIONS.md).
- **Phase 2–8 Implementation Choices**:
  - `DecimalInput` safe numeric entry and `SourceReference` enforcement for documented user limits.
  - Neumaier compensated summation, `-0` normalization, grouped `stationTotals`, and presentation-only `formatters.ts`.
  - Per-profile `LoadingStateProvider` with non-destructive empty-baseline simulation overrides, live envelope evaluation, and atomic `loadConfigurationForProfile` snapshot restore.
  - Recharts `ScatterChart` + `<Polygon>` for exact polygonal CG boundary visualization, `useSyncExternalStore` client mount guard for Next 16 `cacheComponents` prerender safety, and perpendicular-distance `EPSILON = 1e-9` boundary tolerance.
  - Proportional 2D SVG projection (`buildSimulatorProjection`) with horizontal station clustering and mirrored wing fuel display, paired with keyboard/dropdown station reassignment alongside HTML5 drag-and-drop (deferring Three.js post-MVP).
  - Pure scenario cloning and strict same-profile/same-unit comparison diffing in `src/domain/scenarios/`, avoiding cross-datum arithmetic while allowing side-by-side status awareness.
  - Partitioned async `localStorage` persistence (`AeroBalanceRepository`) with schema-version envelopes, per-record Zod quarantine, race-guarded `hasUserMutatedRef` writes, and downloadable/pasted JSON backup validation.

## 10. Known Issues and Risks

- **Sandbox Loopback Socket Restriction**: `npm run build` (Turbopack child processes) and local `next start` / `next dev` probes require `BypassSandbox: true`; `format:check`, `typecheck`, `lint`, `test`, and `npm install --cache /tmp/npm-cache` work inside the sandbox.
- **Phases 7–8 Uncommitted Changes**: Working tree holds uncommitted Phases 7–8 changes on top of commit `cdbab78`.
- **Headless Browser Verification Pending**: `@playwright/test` is not installed yet; real Chromium viewport, persistence across actual browser reloads, PDF export, and accessibility testing are planned for Phase 10.
- **PDF Library Selection Risk (Phase 9)**: Per ADR-007, evaluate official docs and React `19.3.1` / Next `16.5.3` / Node `26.7.0` compatibility (`jspdf` vs `@react-pdf/renderer` vs browser print stylesheet) before installing a PDF library in Phase 9, keeping report model assembly library-agnostic under `src/reports/`.

## 11. User Decisions and Requirements

- **Educational-Only Scope**: Strictly educational simulator; fictional demo data clearly labeled; real aircraft data requires traceable `SourceReference` and never fabricated limits.
- **Core Math**: `Moment = Weight * Arm`, `Total Weight = Empty Weight + Sum(Additional Load Weights)`, `Total Moment = Empty Moment + Sum(Additional Load Moments)`, `CG = Total Moment / Total Weight`.
- **Units**: MVP uses `lb` and `in` (with future `kg` and `mm` possibility); prevent mixed units; support negative arms cleanly.
- **Target Stack**: Next.js App Router, TypeScript strict mode, Tailwind CSS, shadcn/ui, Lucide icons, React Hook Form, Zod, Recharts, 2D aircraft layout first, Vitest + RTL + Playwright, ESLint + Prettier, PDF report generation.
- **Checkpoint Protocol**: Strict one-checkpoint-per-session execution driven by `CONTEXT.md` and resumed via `Continue from CONTEXT.md`.

## 12. Open Questions

### Blocking Questions
- None. Phase 9 (`PDF reporting`) is ready to start immediately upon `Continue from CONTEXT.md`.

### Non-Blocking Questions
- Confirm post-MVP if optional cloud persistence / database sync or metric (`kg`/`mm`) UI toggle will be requested beyond the MVP scope.

### Optional Future Suggestions
- Consider installing `@playwright/test` during Phase 10 to verify desktop/mobile interactive flows, persistence across actual browser reloads, PDF downloads, and accessibility end-to-end in Chromium.

## 13. Next Action

- **Next checkpoint ID**: PHASE 9 – PDF reporting
- **Objective**: Design and implement educational printable & downloadable PDF Weight & Balance reports on `/reports` via a decoupled report builder module (`src/reports/`) and a vetted stable PDF library verified compatible with Next.js `16.5.3` + React `19.3.1` + Node `26.7.0`, including application branding, aircraft profile + source reference/revision or clear `FICTIONAL DEMO DATA — NOT FOR FLIGHT` stamp, configuration metadata, timestamp, empty baseline, loading table with individual moments, total weight/moment/CG, CG envelope boundary visualization (when available), separate four-state validation details, multi-page support, and prominent educational non-operational disclaimers.
- **Starting files or modules**:
  - `src/reports/` (`types.ts`, `report-model.ts`, `pdf-exporter.ts`, `index.ts`, `__tests__/reports.test.ts`)
  - `src/components/reports/` (`report-workspace.tsx`, `report-preview.tsx`, `__tests__/report-workspace.test.tsx`)
  - `src/app/reports/page.tsx` (wire `ReportWorkspace`)
  - `package.json` (after verifying stable PDF library documentation & React 19 / Next 16 compatibility via official npm/docs checks)
- **Prerequisites**:
  - Read `aerobalance-checkpoint-workflow`, `aerobalance-aviation-domain`, and `aerobalance-calculation-engine` skills before designing report models and PDF templates.
  - Benchmark/verify candidate PDF libraries (`jspdf` + `jspdf-autotable` vs `@react-pdf/renderer`) against Node `v26.7.0` / React `19.3.1` / Next `16.5.3` per ADR-007 before installation.
  - Build pure `ReportDocumentModel` derived 100% from `calculateWeightAndBalance` & `evaluateWeightAndBalance` outputs with zero independent math in templates, explicit fictional demo stamps, and zero airworthiness/compliance claims.
- **Acceptance criteria**:
  - Generated PDF content agrees mathematically and consistently with active workbench or selected scenario configuration across single- and multi-page layouts.
  - Fictional demo profiles are unmistakably stamped; missing envelopes/limits clearly show unavailable evaluation states; mandatory educational disclaimer appears cleanly.
  - `/reports` preview and PDF download work cleanly; `format:check`, `typecheck`, `lint`, `test`, and `build` pass.
- **Known dependencies**: Existing `src/domain/`, `LoadingStateProvider`, `ScenarioProvider`, `SettingsProvider`, plus evaluated PDF generator dependency in Phase 9.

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
