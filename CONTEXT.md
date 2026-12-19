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
- **Current project status**: Phase 11 (Metric Units `kg/mm`, Global Display Precision, Beginner Tooltips & HoverCards, DatePicker, Typography, Skeletons & Full shadcn/ui Shell) completed — all Phase 11 features verified cleanly across Vitest and Playwright; optional Phase 12 (3D Loading Visualization) queued cleanly.

## 2. Technology Stack

- **Framework**: Next.js `16.5.3` (App Router, Turbopack, `cacheComponents: true`)
- **Language**: TypeScript `5.9.3` (`strict: true`, `next typegen && tsc --noEmit`)
- **Styling**: Tailwind CSS `4.3.3` + `@tailwindcss/turbopack 4.3.3` + `tw-animate-css 1.5.0`
- **UI component library**: shadcn/ui (`radix-nova`, `shadcn 4.24.1`, `radix-ui 1.9.1`, `react-day-picker`, `date-fns`) + `lucide-react 1.94.0`
- **Forms & validation**: React Hook Form `7.93.0` + Zod `4.6.7` + `@hookform/resolvers 7.0.22`
- **Charting library**: Recharts `3.11.3` (`ScatterChart` + `Polygon` + `ReferenceLine` + `ResponsiveContainer`)
- **Interactive visualization**: Custom 2D SVG aircraft loading layout (Phase 6); optional 3D cabin visualization (Three.js / React Three Fiber) queued as Phase 12
- **Testing framework**: Vitest `5.1.2` (`vitest.config.mts` + `@vitejs/plugin-react 6.3.1`) + React Testing Library `16.3.3` (`@testing-library/jest-dom 8.0.0`, `@testing-library/user-event 14.6.15`, `jsdom 31.3.0`) + Playwright (`@playwright/test`) E2E suites (`e2e/`)
- **Linting & formatting**: ESLint `10.17.0` (`eslint-config-next 16.5.3` + `eslint-config-prettier 10.2.0`) + Prettier `3.10.3`
- **Package manager**: `npm` (`11.19.0`, `package-lock.json`)
- **Persistence strategy**: Local-first (`localStorage` + schema-validated JSON backup/restore via `AeroBalanceRepository` in `src/persistence/`; cloud DB/auth deferred unless required)
- **PDF reporting**: `jspdf 4.2.1` + `jspdf-autotable 5.0.9` with decoupled `ReportDocumentModel` & vector CG chart (`src/reports/`, ADR-010)
- **Verified host runtime**: macOS `27.2.1` (`arm64`), `node v26.7.0`, `npm 11.19.0`, `git 2.54.0`

## 3. Architecture

- **Application architecture**: Layered modular architecture inside Next.js App Router (`src/`), keeping domain math, persistence, reporting, and UI cleanly separated (detailed in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)).
- **Implemented modules (Phases 1–11)**:
  - `src/domain/aircraft/` — Pure TypeScript aircraft models, `IMPERIAL_UNITS` (`lb/in/lb-in`) & `METRIC_UNITS` (`kg/mm/kg-mm`) discriminated unions, Zod schemas, polygon area check, bundled fictional demo profile `AeroTrainer AT-400 (Fictional Demo)`, and Vitest suite
  - `src/domain/loading/` — Pure loading item & configuration types, Zod schemas, immutable operations, and Vitest suite
  - `src/domain/calculations/` — Pure calculation engine (`engine.ts`), coherent Imperial/Metric compatibility & `convertWeight`/`convertArm`/`convertMoment` helpers (`units.ts`), presentation conversion & rounding adapters (`display-units.ts`, `formatters.ts`), typed calculation results & issues (`types.ts`), and Vitest suite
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
  - `src/components/layout/` — Responsive collapsible deep-navy `shadcn/ui` `Sidebar` + `SidebarTrigger` + `Sheet` mobile drawer (`app-shell.tsx`), header `DropdownMenu` global Unit System & Precision switchers + Workspace Quick Navigation menu, `TooltipProvider`, and shared route list (`nav-links.tsx`, `nav-icons.tsx`) with `@media print` sidebar hiding
  - `src/components/common/` — `DecimalInput`, `EducationalNoticeBanner`, `FieldHelpTooltip`, `AviationHoverCard`, `DatePicker`, `Typography*` scale helpers, `StatusIndicator`, `PageHeader`, `PhasePlaceholderCard`
  - `src/components/ui/` — shadcn/ui primitives (`alert`, `badge`, `button`, `calendar`, `card`, `checkbox`, `dropdown-menu`, `hover-card`, `input`, `label`, `popover`, `select`, `separator`, `sheet`, `sidebar`, `skeleton`, `textarea`, `tooltip`)
  - `src/hooks/` — `useUnitFormatters` (`use-unit-formatters.ts`), hydration-safe `useIsMobile` (`use-mobile.ts` using `useSyncExternalStore`)
  - `src/lib/` — Plain-English beginner aviation glossary (`aviation-glossary.ts`), navigation registry (`navigation.ts`), and class helper (`utils.ts`)
  - `e2e/` & `playwright.config.ts` — Playwright end-to-end desktop (`1280x800`) and mobile (`375x812`) workflow tests
  - `README.md` — Production installation, configuration, testing, and deployment documentation
- **Planned future enhancements (Phase 12+)**:
  - Optional 3D cabin/CG visualization (`Three.js` / `React Three Fiber`) on `/simulator` (Phase 12), optional cloud sync / user accounts.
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
- **Key implementation choices**: See [docs/DECISIONS.md](docs/DECISIONS.md) (ADR-001 through ADR-011).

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

- **Current phase**: PHASE 11 – Metric Units (`kg / mm`), Global Display Precision, Beginner Tooltips & Full shadcn/ui Shell
- **Current checkpoint**: PHASE 11
- **Checkpoint status**: Completed
- **Last completed checkpoint**: PHASE 11 – Metric Units (`kg / mm`), Global Display Precision, Beginner Tooltips & Full shadcn/ui Shell
- **Next checkpoint**: PHASE 12 (Optional) – 3D Loading Visualization or Git release commit upon user confirmation
- **Current objective**: Implemented native Metric & Global Imperial/Metric display switching, global decimal precision, beginner plain-English tooltips/hover cards, shadcn/ui Sidebar/DropdownMenu/Skeleton/Calendar DatePicker/Typography, and updated unit, integration, and browser E2E suites.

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
- **Verification result**: Domain isolation check, format, typecheck, lint, Vitest (70/70), Next.js production build, and HTTP `200` checks across all 9 app routes passed.

### PHASE 10 – Complete QA, security, and release preparation
- **Date**: 2026-12-18
- **Objective**: Conduct comprehensive architecture, calculation, aviation-data safety, validation, responsiveness, accessibility, security, and dependency audits; add and run Playwright browser E2E suites across desktop and mobile viewports; create production installation/deployment documentation (`README.md`); and pass all build and verification gates.
- **Files created**:
  - `playwright.config.ts`
  - `e2e/desktop.spec.ts`
  - `e2e/mobile.spec.ts`
  - `README.md`
- **Files modified**:
  - `package.json`, `package-lock.json` (added `@playwright/test` devDependency and `"test:e2e": "playwright test"`)
  - `src/components/layout/app-shell.tsx` (added `print:hidden` to desktop sidebar and sticky top bar for clean print output)
  - `src/app/guide/page.tsx`, `src/components/aircraft/aircraft-workspace.tsx`, `src/components/aircraft/aircraft-profile-form.tsx`, `src/components/calculator/calculation-summary-cards.tsx`, `src/components/dashboard/dashboard-overview.tsx`, `src/components/settings/settings-workspace.tsx` (resolved stale early-phase copy and aligned Settings decimal labels with report behavior)
  - `docs/TESTING.md`, `CONTEXT.md`
- **Audit & QA findings resolved**:
  - Removed stale phase-placeholder phrasing in UI copy (`aircraft-workspace.tsx`, `aircraft-profile-form.tsx`, `calculation-summary-cards.tsx`, `guide/page.tsx`, `dashboard-overview.tsx`) and clarified report precision labels on `/settings`.
  - Hid sidebar and top bar chrome cleanly on `@media print` (`print:hidden`) in `app-shell.tsx` so printing `/reports` frames only the report sheet and educational disclaimer.
  - Verified zero `dangerouslySetInnerHTML`, `eval`, `new Function`, DOM injection, fabricated real aircraft brands (`Cessna`, `Piper`, etc.), leftover debug logs, or secrets anywhere in `src/`, and `0` vulnerabilities from `npm audit`.
- **Verification performed**:
  - Domain isolation check + security/aviation-data grep scans across `src/`
  - Dependency security audit (`npm audit --audit-level=moderate`) -> 0 vulnerabilities
  - `npm run format:check`, `npm run typecheck`, `npm run lint`, `npm run test` (`70` passing tests across `16` test files)
  - `npm run build` (Next.js `16.5.3` Turbopack production build across all `12/12` static routes, run outside sandbox)
  - Playwright E2E suite (`npm run test:e2e`, run against Chrome outside sandbox): `2 passed` (`desktop-chrome` 1280x800 full end-to-end calculation -> `page.reload()` persistence -> 2D simulator -> envelope -> scenarios duplication -> PDF download -> storage clear + Skip Link a11y; `mobile-chrome` 375x812 drawer navigation, `>= 44px` touch targets, and zero horizontal overflow across all routes, with zero `console.error`/`pageerror`).
- **Verification result**: Every MVP acceptance criterion, test suite (Vitest 70/70 + Playwright E2E 2/2), security audit, typecheck, lint check, and production build passed cleanly after final edits.

### PHASE 11 – Metric Units (`kg / mm`), Global Display Precision, Beginner Tooltips & Full shadcn/ui Shell
- **Date**: 2026-12-18
- **Objective**: Add coherent native Metric (`kg`, `mm`, `kg-mm`) support plus live global Imperial <-> Metric switching and global decimal precision across every screen, add plain-English beginner tooltips & hover cards (`aviation-glossary.ts`), and upgrade the UI shell to full shadcn/ui (`Sidebar`, `DropdownMenu`, `Tooltip`, `HoverCard`, `Skeleton`, `Calendar`/`Popover` `DatePicker`, Typography helpers).
- **Files created**:
  - `src/domain/calculations/display-units.ts`
  - `src/lib/aviation-glossary.ts`
  - `src/hooks/use-mobile.ts`, `src/hooks/use-unit-formatters.ts`
  - `src/components/ui/{calendar,dropdown-menu,hover-card,popover,sidebar,skeleton,tooltip}.tsx`
  - `src/components/common/{aviation-hover-card,date-picker,field-help-tooltip,typography}.tsx`
- **Files modified**:
  - `package.json`, `package-lock.json` (added `react-day-picker`, `date-fns`)
  - `src/app/globals.css`, `src/components/layout/{app-shell,nav-links}.tsx`, `src/components/common/page-header.tsx`
  - `src/domain/aircraft/{types,schemas,index}.ts`, `src/domain/calculations/{units,index}.ts`
  - `src/persistence/{types,schemas}.ts`, `src/components/providers/settings-provider.tsx`
  - `src/reports/{report-model,pdf-exporter}.ts`
  - `src/components/{dashboard,aircraft,calculator,envelope,simulator,scenarios,reports,settings}/*.tsx`
  - Tests & docs: `src/domain/aircraft/__tests__/aircraft.test.ts`, `src/domain/calculations/__tests__/calculations.test.ts`, `src/persistence/__tests__/persistence.test.ts`, `src/reports/__tests__/reports.test.ts`, `src/components/settings/__tests__/settings-workspace.test.tsx`, `e2e/desktop.spec.ts`, `docs/{DECISIONS,TESTING,PROJECT_PLAN}.md`, `README.md`, `CONTEXT.md`
- **Important decisions**: Recorded as `ADR-011` in [docs/DECISIONS.md](docs/DECISIONS.md) (preserved full internal IEEE-754 precision with presentation-time unit/rounding conversion; converted `use-mobile.ts` to `useSyncExternalStore` to satisfy React 19 ESLint rules; deferred optional 3D cabin visualization to Phase 12).
- **Verification performed**:
  - Domain isolation + `npm audit` (0 vulnerabilities)
  - `npm run format:check`, `npm run typecheck`, `npm run lint`, `npm run test` (`75` passing tests across `16` test files)
  - `npm run build` (`12/12` routes compiled cleanly) and `npm run test:e2e` (`2` Playwright Chrome suites passed verifying Sidebar, Units/Precision DropdownMenu `lb/in <-> kg/mm`, Tooltip popover, Report `DatePicker`, PDF download, and zero overflow)
- **Verification result**: All static, unit, integration, production build, and Playwright end-to-end checks passed cleanly.

## 8. Current Implementation State

- **Implemented functionality**:
  - Complete AeroBalance application across all 9 live routes with coherent Imperial (`lb/in/lb-in`) AND Metric (`kg/mm/kg-mm`) calculation/display support, global decimal precision, beginner plain-English tooltips/hover cards, calendar `DatePicker`, and collapsible shadcn/ui `Sidebar` + Top Menu Bar.
  - Pure domain modules under `src/domain/` with zero UI/storage/PDF coupling.
  - Decoupled local-first repository (`src/persistence/`) with Zod quarantine & JSON backup export/restore.
  - Decoupled PDF engine (`src/reports/`) generating vector plots & formatted reports in active unit system and precision.
- **Incomplete functionality**: Only optional future enhancements remain (Phase 12: optional Three.js 3D cabin visualization; optional server/cloud synchronization).
- **Existing UI screens**: `/`, `/aircraft`, `/calculator`, `/envelope`, `/simulator`, `/scenarios`, `/reports`, `/settings`, `/guide` (all live).
- **Existing API functionality**: Client-first architecture (ADR-005); zero backend credentials required for local educational use.
- **Existing calculations**: Pure domain engines under `src/domain/`.
- **Existing data models**: Pure domain schemas under `src/domain/`, persistence envelopes under `src/persistence/`, report document models under `src/reports/`.
- **Existing tests**: 75 passing Vitest unit/RTL integration tests across 16 files + 2 passing desktop/mobile Chrome Playwright E2E workflow suites in `e2e/`.

## 9. Technical Decisions

- **ADR-001 to ADR-011**: Documented in [docs/DECISIONS.md](docs/DECISIONS.md).
- **Phase 2–11 Implementation Choices**:
  - `DecimalInput` safe numeric entry and `SourceReference` enforcement for documented user limits.
  - Neumaier compensated summation, `-0` normalization, grouped `stationTotals`, and presentation-only `formatters.ts` / `display-units.ts`.
  - Coherent `IMPERIAL_UNITS` (`lb/in/lb-in`) and `METRIC_UNITS` (`kg/mm/kg-mm`) discriminated unions, `useUnitFormatters` live display/input conversion, and global Weight/CG decimal precision via `SettingsProvider` (`useDisplayPreferences`).
  - Full shadcn/ui shell (`Sidebar`, `DropdownMenu`, `Tooltip`, `HoverCard`, `Skeleton`, `Calendar` + `Popover` `DatePicker`, Typography helpers) + beginner plain-English aviation glossary (`src/lib/aviation-glossary.ts`).
  - Per-profile `LoadingStateProvider` with non-destructive empty-baseline simulation overrides, live envelope evaluation, and atomic `loadConfigurationForProfile` snapshot restore.
  - Recharts `ScatterChart` + `<Polygon>` for exact polygonal CG boundary visualization, `useSyncExternalStore` client mount guard for Next 16 `cacheComponents` prerender safety, and perpendicular-distance `EPSILON = 1e-9` boundary tolerance.
  - Proportional 2D SVG projection (`buildSimulatorProjection`) with horizontal station clustering and mirrored wing fuel display, paired with keyboard/dropdown station reassignment alongside HTML5 drag-and-drop (Phase 12 optional 3D queued).
  - Pure scenario cloning and strict same-profile/same-unit comparison diffing in `src/domain/scenarios/`, avoiding cross-datum arithmetic while allowing side-by-side status awareness.
  - Partitioned async `localStorage` persistence (`AeroBalanceRepository`) with schema-version envelopes, per-record Zod quarantine, race-guarded `hasUserMutatedRef` writes, and downloadable/pasted JSON backup validation.
  - Decoupled `ReportDocumentModel` + `jsPDF 4.2.1` + functional `jspdf-autotable 5.0.9` with native vector CG polygon plotting, WinAnsi text normalization, and prerender-safe timestamp handling (ADR-010).
  - Playwright E2E suites split cleanly in `e2e/{desktop,mobile}.spec.ts` using separate `testMatch` projects against real Chromium (`1280x800` & `375x812`) cleanly isolated from Vitest (`src/**/*.test.*`).

## 10. Known Issues and Risks

- **Sandbox Loopback Socket Restriction**: Running `npm run build` (Turbopack child processes), `npx next start` `curl` port probes, and `npm run test:e2e` (`http://localhost:3105`) requires running outside strict sandbox network restrictions; `npm audit`, `format:check`, `typecheck`, `lint`, and all 75 Vitest tests run inside the sandbox.
- **Playwright Browser Binary in Fresh Environments**: Local execution in Playwright uses installed system Chrome (`channel: "chrome"`) or Playwright Chromium (`npx playwright install chromium` in fresh CI containers where `CI` is set).
- **Uncommitted Phase 11 Changes**: Working tree holds Phase 11 changes on top of commit `fb0cd51` (ready to commit cleanly whenever requested).

## 11. User Decisions and Requirements

- **Educational-Only Scope**: Strictly educational simulator; fictional demo data clearly labeled; real aircraft data requires traceable `SourceReference` and never fabricated limits.
- **Core Math**: `Moment = Weight * Arm`, `Total Weight = Empty Weight + Sum(Additional Load Weights)`, `Total Moment = Empty Moment + Sum(Additional Load Moments)`, `CG = Total Moment / Total Weight`.
- **Units**: Coherent Imperial (`lb` / `in` / `lb-in`) and Metric SI (`kg` / `mm` / `kg-mm`) supported natively and dynamically; prevent mixed units; support negative arms cleanly; global display rounding across UI & PDFs (Phase 11).
- **Target Stack**: Next.js App Router, TypeScript strict mode, Tailwind CSS, shadcn/ui, Lucide icons, React Hook Form, Zod, Recharts, 2D aircraft layout first, Vitest + RTL + Playwright, ESLint + Prettier, PDF report generation.
- **Checkpoint Protocol**: Strict one-checkpoint-per-session execution driven by `CONTEXT.md` and resumed via `Continue from CONTEXT.md`.

## 12. Open Questions

### Blocking Questions
- None. `PHASE 0` through `PHASE 11` are complete and verified.

### Non-Blocking Questions
- Confirm whether you would like to commit Phase 11 to Git or begin **Phase 12 (Optional 3D Cabin Visualization)** with Three.js / React Three Fiber.

### Optional Future Suggestions
- Phase 12: 3D aircraft loading visualization (React Three Fiber) synchronized with `LoadingStateProvider`, optional backend/database sync + user auth.

## 13. Next Action

- **Next checkpoint ID**: PHASE 12 (Optional) – 3D Cabin Loading Visualization (or Git Commit & Release)
- **Objective**: All Phases 0–11 (including Metric `kg/mm`, Global Precision, Beginner Tooltips, Calendar DatePicker, Skeletons, Typography, and Full shadcn/ui Shell) are complete. Await user decision before starting Phase 12 or committing changes.
- **Starting files or modules**: [src/components/simulator/simulator-workspace.tsx](src/components/simulator/simulator-workspace.tsx), [CONTEXT.md](CONTEXT.md), [docs/PROJECT_PLAN.md](docs/PROJECT_PLAN.md)
- **Prerequisites**: Review Phase 11 handoff report and send `Continue from CONTEXT.md` with confirmation if Phase 12 (3D simulator) or a Git commit is requested.
- **Acceptance criteria**: 3D visualization must strictly reflect domain station weights and CG without altering math, or cleanly commit Phase 11 work.
- **Known dependencies**: Three.js / `@react-three/fiber` / `@react-three/drei` only if Phase 12 is approved.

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
- **2026-12-18 (PHASE 10)**: Completed architecture, aviation-safety, accessibility, security (`npm audit`: 0 vulnerabilities), and copy QA fixes; configured and passed desktop (`1280x800`) and mobile (`375x812`) Playwright E2E workflows (`npm run test:e2e`); and authored production [README.md](README.md).
- **2026-12-18 (PHASE 11)**: Added native Metric (`kg/mm/kg-mm`) support alongside Imperial (`lb/in/lb-in`), live Global Unit & Precision switchers across all UI views and PDF exports, plain-English beginner tooltips & hover cards (`src/lib/aviation-glossary.ts`), full shadcn/ui shell (`Sidebar`, `DropdownMenu`, `Skeleton`, `Calendar`/`Popover` `DatePicker`, Typography helpers), 5 new Vitest tests (`75` total), updated E2E workflows (`2` passed), and updated docs/`CONTEXT.md`.
