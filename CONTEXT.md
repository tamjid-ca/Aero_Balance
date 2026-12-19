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
- **Current project status**: Phase 6 (Interactive loading simulator) completed; ready for Phase 7.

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
- **Persistence strategy**: Session state for Phases 2–7; local-first (`localStorage` + JSON import/export behind repository interfaces in Phase 8; cloud DB/auth deferred unless required)
- **PDF reporting**: To be selected in Phase 9 after verifying React/Next.js/Node 26 compatibility (`@react-pdf/renderer`, `jspdf`, or print-to-PDF evaluation)
- **Verified host runtime**: macOS `27.2.1` (`arm64`), `node v26.7.0`, `npm 11.19.0`, `git 2.54.0`

## 3. Architecture

- **Application architecture**: Layered modular architecture inside Next.js App Router (`src/`), keeping domain math, persistence, reporting, and UI cleanly separated (detailed in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)).
- **Implemented modules (Phases 1–6)**:
  - `src/domain/aircraft/` — Pure TypeScript aircraft models, Zod schemas, polygon area check, bundled fictional demo profile `AeroTrainer AT-400 (Fictional Demo)`, and Vitest suite
  - `src/domain/loading/` — Pure loading item & configuration types, Zod schemas, immutable operations, and Vitest suite
  - `src/domain/calculations/` — Pure calculation engine (`engine.ts`), unit compatibility & conversion helpers (`units.ts`), precision-safe display formatters (`formatters.ts`), typed calculation results & issues (`types.ts`), and Vitest suite
  - `src/domain/envelope/` — Pure polygonal CG envelope geometry (`geometry.ts`), independent four-state weight-limit & envelope evaluator (`evaluator.ts`), typed results (`types.ts`), exports (`index.ts`), and Vitest suite (`__tests__/envelope.test.ts`)
  - `src/app/` — App Router layout shell (`layout.tsx`, `globals.css`), dashboard (`page.tsx`), aircraft profiles (`aircraft/page.tsx`), calculator (`calculator/page.tsx`), CG envelope (`envelope/page.tsx`), 2D simulator (`simulator/page.tsx`), guide (`guide/page.tsx`), and Phase 7–9 placeholders
  - `src/components/providers/` — `AircraftProfileProvider` (`aircraft-profile-provider.tsx`) and `LoadingStateProvider` (`loading-state-provider.tsx`) computing both `calculationResult` and `evaluationResult`
  - `src/components/aircraft/` — `AircraftWorkspace`, `AircraftProfileForm`, `ProfileDetailView`
  - `src/components/calculator/` — `CalculatorWorkspace`, `CalculationSummaryCards`, `EmptyBaselineCard`, `LoadingItemsEditor`, `StationBreakdownCard`, and RTL integration suite
  - `src/components/envelope/` — `CgEnvelopeChart` (Recharts `ScatterChart` + `Polygon`), `EvaluationDiagnostics`, `EnvelopeWorkspace`, and RTL integration suite
  - `src/components/simulator/` — Pure 2D longitudinal station/CG projection (`layout-geometry.ts`), interactive top-view SVG blueprint (`aircraft-diagram-2d.tsx`), `StationInspectorPanel`, `SimulatorWorkspace`, and Vitest unit + RTL integration tests
  - `src/components/dashboard/` — `DashboardOverview` (live telemetry, live Recharts CG envelope plot, and live four-state evaluation panel)
  - `src/components/layout/` — Responsive deep-navy desktop sidebar, mobile `Sheet` drawer (`app-shell.tsx`), shared active route list (`nav-links.tsx`, `nav-icons.tsx`)
  - `src/components/common/` — `DecimalInput`, `EducationalNoticeBanner`, `StatusIndicator`, `PageHeader`, `PhasePlaceholderCard`
  - `src/components/ui/` — shadcn/ui primitives (`alert`, `badge`, `button`, `card`, `checkbox`, `input`, `label`, `select`, `separator`, `sheet`, `textarea`)
  - `src/lib/` — Navigation registry (`navigation.ts`) and class helper (`utils.ts`)
- **Planned modules (Phase 7+)**:
  - `src/domain/scenarios/` & `src/components/scenarios/` — Immutable scenario cloning and comparison diffing (Phase 7)
  - `src/persistence/` — Storage interfaces and `localStorage` adapter (Phase 8)
  - `src/reports/` — Library-agnostic `ReportDocumentModel` and PDF exporter (Phase 9)
- **Important data structures implemented**:
  - `src/domain/aircraft/types.ts`: `MeasurementUnits`, `DataClassification`, `DataValidationStatus`, `SourceReference`, `LoadingStation`, `WeightLimits`, `CgEnvelopeDefinition`, `AircraftProfile`
  - `src/domain/loading/types.ts`: `LoadingItem`, `LoadingConfiguration`, `SupportedOrFutureWeightUnit`, `SupportedOrFutureArmUnit`
  - `src/domain/calculations/types.ts`: `CalculationStatus`, `CalculationIssue`, `EmptyAircraftInput`, `ItemCalculationResult`, `StationSubtotalResult`, `WeightAndBalanceResult`, `LoadingDeltaResult`
  - `src/domain/envelope/types.ts`: `ENVELOPE_EPSILON`, `EnvelopePoint`, `PolygonContainmentResult`, `WeightLimitItemCheck`, `SingleEnvelopeCheckResult`, `EvaluationReason`, `LoadingEvaluationResult`
- **Calculation & envelope engine location**: `src/domain/calculations/` and `src/domain/envelope/` (100% pure TypeScript, zero UI/storage dependencies).
- **Persistence architecture**: Decoupled repository pattern (`src/persistence/`, scheduled for Phase 8).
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

- **Current phase**: PHASE 6 – Interactive loading simulator
- **Current checkpoint**: PHASE 6
- **Checkpoint status**: Completed
- **Last completed checkpoint**: PHASE 6 – Interactive loading simulator
- **Next checkpoint**: PHASE 7 – Scenario management and comparison
- **Current objective**: Completed the 2D interactive top-view aircraft loading simulator on `/simulator` (`layout-geometry.ts`, `AircraftDiagram2D`, `StationInspectorPanel`, `SimulatorWorkspace`), synchronized directly with `LoadingStateProvider`, `calculateWeightAndBalance`, `evaluateWeightAndBalance`, compact `CgEnvelopeChart`, and `EvaluationDiagnostics`; ready to implement scenario management and comparison in Phase 7.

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
- **Files created**:
  - `src/components/simulator/layout-geometry.ts`
  - `src/components/simulator/aircraft-diagram-2d.tsx`
  - `src/components/simulator/station-inspector-panel.tsx`
  - `src/components/simulator/simulator-workspace.tsx`
  - `src/components/simulator/__tests__/layout-geometry.test.ts`
  - `src/components/simulator/__tests__/simulator-workspace.test.tsx`
- **Files modified**:
  - `src/app/simulator/page.tsx` (renders `SimulatorWorkspace`)
  - `CONTEXT.md`
- **Implemented features**:
  - Proportional 2D longitudinal SVG coordinate projection (`buildSimulatorProjection`) supporting negative nose arms, datum `0` reference line, allowable CG span highlight, empty CG tick, live CG marker, wing tank separation, and automatic non-overlapping vertical clustering for colocated fuselage stations.
  - `AircraftDiagram2D` top-view SVG canvas displaying interactive station targets (including mirrored left/right wing tank views synced to the shared fuel station), station weight totals/limits, draggable existing item chips, and draggable new payload tokens (`Passenger`, `Baggage`, `Cargo`, `Fuel`).
  - `StationInspectorPanel` displaying station arm, subtotal weight & moment, item enable/disable toggles, `DecimalInput` weight editing, accessible `"Move to Station"` `<Select>`, `"Add Load Here"`, and remove actions so touch/keyboard users have full parity without requiring pointer drag.
  - `SimulatorWorkspace` pairing the 2D simulator and inspector with aircraft switching, fictional demo notices, live telemetry cards (`Total Loaded Weight`, `Total Moment`, `Calculated CG`, separate `Weight Limits` + `CG Envelope` badges), compact `CgEnvelopeChart`, and `EvaluationDiagnostics`.
- **Important decisions**:
  - Clustered horizontally overlapping fuselage stations in `buildSimulatorProjection` before placing boxes (`height = 64` for up to 2 colocated bays, scaled down for 3+) after unit testing exposed vertical overlap when adjacent stations shared an arm.
  - Provided accessible click/keyboard station selection + `"Move to Station"` `<Select>` alongside HTML5 drag-and-drop so mobile, touch, and screen-reader users can reassign loads with identical calculation accuracy, while deferring 3D/Three.js complexity cleanly.
- **Verification performed**:
  - Domain isolation check across `src/domain/` confirming zero React, Next.js, DOM, or persistence imports
  - `npm run format:check`, `npm run typecheck`, `npm run lint`, `npm run test` (`49` passing tests across `10` test files, including `3` pure geometry projection tests and `3` RTL `SimulatorWorkspace` drag-and-drop/sync integration tests)
  - `npm run build` (Next.js 16.5.3 Turbopack production build across static routes, run outside sandbox)
  - `next start -p 3100` HTTP smoke check confirming HTTP `200` on `/`, `/calculator`, `/envelope`, and `/simulator` (run outside sandbox)
- **Verification result**: All static checks, unit/component tests (49/49), production build, and HTTP route checks passed after final edits. Real headless browser visual testing (Playwright) remains pending until Phase 10.

## 8. Current Implementation State

- **Implemented functionality**:
  - App Router shell, design system, 9 route views, educational notice banner, accessible status indicators.
  - Pure aircraft domain types, Zod schemas, fictional demonstration profile (`AeroTrainer AT-400`), and interactive `/aircraft` profile manager.
  - Pure loading item domain & immutable operations (`src/domain/loading/`).
  - Pure W&B calculation engine (`src/domain/calculations/`).
  - Pure polygonal CG envelope & four-state evaluation engine (`src/domain/envelope/`) + Recharts plot (`CgEnvelopeChart`) + diagnostics (`EvaluationDiagnostics`).
  - Interactive 2D aircraft loading simulator (`src/components/simulator/`, `/simulator`) with SVG top-view blueprint, drag-and-drop payload reassignment, station inspector, and live CG/envelope sync.
  - Interactive `/aircraft`, `/calculator`, `/envelope`, `/simulator`, `/guide`, and live Dashboard (`/`).
- **Incomplete functionality**: Scenarios management & comparison (Phase 7), local persistence (Phase 8), PDF reporting (Phase 9), and Playwright E2E suite (Phase 10).
- **Existing UI screens**: `/`, `/aircraft`, `/calculator`, `/envelope`, `/simulator`, `/guide` (all live), plus `/scenarios`, `/reports`, `/settings` placeholders.
- **Existing API functionality**: None yet.
- **Existing calculations**: Calculation & polygonal CG envelope evaluation engines live in `src/domain/calculations/` and `src/domain/envelope/`.
- **Existing data models**: Aircraft, loading, calculation, and envelope evaluation models under `src/domain/`.
- **Existing tests**: 49 passing Vitest tests across 10 files (pure domain unit tests, simulator geometry tests, and RTL integration tests).

## 9. Technical Decisions

- **ADR-001 to ADR-009**: Documented in [docs/DECISIONS.md](docs/DECISIONS.md).
- **Phase 2–6 Implementation Choices**:
  - `DecimalInput` safe numeric entry and `SourceReference` enforcement for documented user limits.
  - Neumaier compensated summation, `-0` normalization, grouped `stationTotals`, and presentation-only `formatters.ts`.
  - Per-profile `LoadingStateProvider` with non-destructive empty-baseline simulation overrides and live envelope evaluation.
  - Recharts `ScatterChart` + `<Polygon>` for exact polygonal CG boundary visualization, `useSyncExternalStore` client mount guard for Next 16 `cacheComponents` prerender safety, and perpendicular-distance `EPSILON = 1e-9` boundary tolerance.
  - Proportional 2D SVG projection (`buildSimulatorProjection`) with horizontal station clustering and mirrored wing fuel display, paired with keyboard/dropdown station reassignment alongside HTML5 drag-and-drop (deferring Three.js post-MVP).

## 10. Known Issues and Risks

- **Sandbox Loopback Socket Restriction**: `npm run build` (Turbopack child processes) and local `next start` / `next dev` probes require `BypassSandbox: true`; `format:check`, `typecheck`, `lint`, `test`, and `npm install --cache /tmp/npm-cache` work inside the sandbox.
- **Uncommitted Phases 1–6 Changes**: Working tree currently holds uncommitted Phases 1–6 additions on top of Phase 0 commit `a2537e7`.
- **Headless Browser Verification Pending**: `@playwright/test` is not installed yet; real Chromium viewport, SVG drag-and-drop pointer behavior, and accessibility testing are planned for Phase 10.
- **Scenario Isolation Risk (Phase 7)**: Ensure Phase 7 clones scenario `items` and `baselineOverride` snapshots deeply by value so editing or deleting one scenario cannot mutate sibling scenarios or corrupt `LoadingStateProvider`.

## 11. User Decisions and Requirements

- **Educational-Only Scope**: Strictly educational simulator; fictional demo data clearly labeled; real aircraft data requires traceable `SourceReference` and never fabricated limits.
- **Core Math**: `Moment = Weight * Arm`, `Total Weight = Empty Weight + Sum(Additional Load Weights)`, `Total Moment = Empty Moment + Sum(Additional Load Moments)`, `CG = Total Moment / Total Weight`.
- **Units**: MVP uses `lb` and `in` (with future `kg` and `mm` possibility); prevent mixed units; support negative arms cleanly.
- **Target Stack**: Next.js App Router, TypeScript strict mode, Tailwind CSS, shadcn/ui, Lucide icons, React Hook Form, Zod, Recharts, 2D aircraft layout first, Vitest + RTL + Playwright, ESLint + Prettier, PDF report generation.
- **Checkpoint Protocol**: Strict one-checkpoint-per-session execution driven by `CONTEXT.md` and resumed via `Continue from CONTEXT.md`.

## 12. Open Questions

### Blocking Questions
- None. Phase 7 is ready to start immediately upon `Continue from CONTEXT.md`.

### Non-Blocking Questions
- None blocking Phase 7.

### Optional Future Suggestions
- Consider installing `@playwright/test` during Phase 10 to verify desktop/mobile SVG interactions, drag-and-drop, and PDF export flows in a headless browser.

## 13. Next Action

- **Next checkpoint ID**: PHASE 7 – Scenario management and comparison
- **Objective**: Build scenario management and multi-scenario side-by-side comparison on `/scenarios` backed by pure domain comparison logic (`src/domain/scenarios/`), enabling users to create scenarios, capture the active workbench configuration, duplicate, edit, delete, load back into the active calculator/simulator, and compare weights, moments, CG shifts, and independent validation results across scenarios.
- **Starting files or modules**:
  - `src/domain/scenarios/` (`types.ts`, `operations.ts`, `index.ts`, `__tests__/scenarios.test.ts`)
  - `src/components/providers/loading-state-provider.tsx` (snapshot capture / restore helper if needed)
  - `src/components/scenarios/` (`scenario-workspace.tsx`, `scenario-comparison-view.tsx`, `__tests__/scenario-workspace.test.tsx`)
  - `src/app/scenarios/page.tsx` (wire `ScenarioWorkspace`)
- **Prerequisites**:
  - Read `aerobalance-checkpoint-workflow`, `aerobalance-aviation-domain`, and `aerobalance-calculation-engine` skills before designing scenario models and comparisons.
  - Derive every compared weight, moment, CG, delta, and validation badge strictly from `calculateWeightAndBalance`, `calculateLoadingDelta`, and `evaluateWeightAndBalance` inside pure domain functions.
  - Enforce deep immutable cloning when duplicating or editing scenarios so scenarios remain isolated.
- **Acceptance criteria**:
  - Multiple scenarios per aircraft profile can be created, duplicated, edited, and deleted independently without mutating sibling scenarios.
  - Side-by-side comparison accurately computes weight delta, moment delta, CG shift, and evaluation differences against a selected baseline scenario.
  - Clearly labels fictional demonstration data and handles mismatched aircraft profiles or unavailable limits safely; `format:check`, `typecheck`, `lint`, `test`, and `build` pass.
- **Known dependencies**: Existing `src/domain/{aircraft,loading,calculations,envelope}/` and `LoadingStateProvider` (no new external runtime dependencies expected).

## 14. Change History

- **2026-12-17 (PHASE 0)**: Initialized repository foundation, rules, custom skills, docs, and `CONTEXT.md` (committed as `a2537e7`).
- **2026-12-17 (PHASE 1)**: Scaffolded Next.js `16.5.3` App Router with strict TypeScript `5.9.3`, Tailwind CSS `4.3.3`, shadcn/ui, ESLint, Prettier, Vitest, aviation dashboard shell, educational notice banner, and 9 navigation routes.
- **2026-12-17 (PHASE 2)**: Implemented pure `src/domain/aircraft/` models and Zod schemas, bundled fictional `AeroTrainer AT-400 (Fictional Demo)` profile, built interactive `/aircraft` creation/editing/selector UI with `react-hook-form`, wired `AircraftProfileProvider` across the shell and Dashboard, and added 11 aircraft domain unit tests.
- **2026-12-17 (PHASE 3)**: Implemented pure `src/domain/loading/` and `src/domain/calculations/` modules with 16 unit tests (29 total passing).
- **2026-12-17 (PHASE 4)**: Built interactive `/calculator` workspace, shared `LoadingStateProvider`, shared `DecimalInput`, live Dashboard telemetry, and React Testing Library integration tests (32 total tests passing).
- **2026-12-17 (PHASE 5)**: Implemented pure polygonal CG envelope & four-state evaluation engine (`src/domain/envelope/`), Recharts CG envelope plotting (`CgEnvelopeChart`), diagnostics breakdown across `/envelope`, `/calculator`, and Dashboard `/`, and 11 new tests (43 total passing).
- **2026-12-17 (PHASE 6)**: Built the 2D interactive aircraft loading simulator (`src/components/simulator/`, `/simulator`) with proportional SVG station projection, wing fuel mirrors, drag-and-drop and keyboard/select station loading controls synced live with `LoadingStateProvider`, compact Recharts envelope plot, diagnostics, and 6 new tests (49 total passing).
