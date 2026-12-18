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
- **Current project status**: Phase 0 (Project discovery and development foundation) completed; ready for Phase 1.

## 2. Technology Stack

- **Framework**: Next.js (App Router) — planned for Phase 1
- **Language**: TypeScript (`strict: true`) — planned for Phase 1
- **Styling**: Tailwind CSS — planned for Phase 1
- **UI component library**: shadcn/ui + Lucide icons — planned for Phase 1
- **Forms & validation**: React Hook Form + Zod — planned for Phase 1/2
- **Charting library**: Recharts (for weight/moment/CG envelope visualization) — planned for Phase 5
- **Interactive visualization**: Custom 2D SVG aircraft loading layout (Phase 6); 3D (Three.js / React Three Fiber) deferred unless post-MVP value is justified
- **Testing framework**: Vitest + React Testing Library + Playwright (`@playwright/test`) — planned for Phase 1/3+
- **Linting & formatting**: ESLint + Prettier — planned for Phase 1
- **Package manager**: `npm` (`11.19.0` installed; `pnpm` and `corepack` are not installed in the current environment)
- **Persistence strategy**: Local-first (`localStorage` + JSON import/export behind repository interfaces in Phase 8; cloud DB/auth deferred unless required)
- **PDF reporting**: To be selected in Phase 9 after verifying React/Next.js/Node 26 compatibility (`@react-pdf/renderer`, `jspdf`, or print-to-PDF evaluation)
- **Verified host runtime**: macOS `27.2.1` (`arm64`), `node v26.7.0`, `npm 11.19.0`, `git 2.54.0`

## 3. Architecture

- **Application architecture**: Layered modular architecture inside Next.js App Router (`src/`), keeping domain math, persistence, reporting, and UI cleanly separated (detailed in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)).
- **Main modules (planned for Phase 1+)**:
  - `src/domain/aircraft/` — Aircraft profile models, Zod schemas, station configs, source references, fictional demo factory
  - `src/domain/loading/` — Loading items (`seat`, `baggage`, `cargo`, `fuel`, `other`) and configuration helpers
  - `src/domain/calculations/` — Pure calculations (`Moment = Weight * Arm`, `Total Weight`, `Total Moment`, `CG = Total Moment / Total Weight`), unit checks, formatting
  - `src/domain/envelope/` — Polygonal `(cg, weight)` validation, weight-limit checks, four-state evaluation result
  - `src/domain/scenarios/` — Immutable scenario cloning and comparison diffing
  - `src/persistence/` — Storage interfaces and `localStorage` adapter
  - `src/reports/` — Library-agnostic `ReportDocumentModel` and PDF exporter
  - `src/components/` and `src/app/` — Aviation dashboard shell, calculator, 2D simulator, envelope plot, scenarios, reports, educational guide
- **Important data structures**:
  - `MeasurementUnits` (`lb`, `in`, `lb-in` for MVP; extensible to `kg`, `mm`)
  - `DataClassification` (`'demonstration' | 'user_documented'`)
  - `SourceReference` (document title, authority, revision/date, page/section, variant, applicability notes)
  - `CgEnvelopeVertex` (`{ cg, weight }` closed polygon coordinates)
  - `EvaluationResult` (separating calculation completion, weight-limit evaluation, CG-envelope evaluation, and unavailable source data)
- **Calculation engine location**: `src/domain/calculations/` and `src/domain/envelope/` (not yet scaffolded; scheduled for Phase 3 and Phase 5).
- **Persistence architecture**: Decoupled repository pattern (`src/persistence/`), independent of `src/domain/`.
- **Key implementation choices**: See [docs/DECISIONS.md](docs/DECISIONS.md) (ADR-001 through ADR-008).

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

- **Current phase**: PHASE 0 – Project discovery and development foundation
- **Current checkpoint**: PHASE 0
- **Checkpoint status**: Completed
- **Last completed checkpoint**: PHASE 0 – Project discovery and development foundation
- **Next checkpoint**: PHASE 1 – Project scaffold and design system
- **Current objective**: Completed Phase 0 discovery, architecture/policy documentation, Antigravity rules/skills setup, and `CONTEXT.md` initialization; ready to scaffold the Next.js application in Phase 1.

## 7. Completed Work

### PHASE 0 – Project discovery and development foundation
- **Date**: 2026-12-17
- **Objective**: Inspect workspace, Git state, environment, and Antigravity customizations; establish architecture, roadmap, policies, custom skills, project rules, and initial `CONTEXT.md`.
- **Files created**:
  - `.agents/rules/aerobalance-project-rules.md`
  - `.agents/skills/aerobalance-checkpoint-workflow/SKILL.md`
  - `.agents/skills/aerobalance-aviation-domain/SKILL.md`
  - `.agents/skills/aerobalance-calculation-engine/SKILL.md`
  - `docs/PROJECT_PLAN.md`
  - `docs/ARCHITECTURE.md`
  - `docs/DECISIONS.md`
  - `docs/AVIATION_DATA_POLICY.md`
  - `docs/TESTING.md`
  - `CONTEXT.md`
- **Files modified**: None (new empty Git repository)
- **Implemented features**: Complete project foundation, aviation safety policy, testing strategy, checkpoint workflow, and architectural specification (no application code scaffolded yet, per Phase 0 rules).
- **Important decisions**: Standardized on `npm` (`pnpm` unavailable), pure `src/domain/` isolation, polygonal CG envelopes with 4-state evaluation, `lb`/`in` MVP units, local-first persistence, 2D-first loading simulator, and deferred PDF library verification until Phase 9.
- **Verification performed**:
  - Workspace & Git inspection (`ls -la`, `git status`, `git remote -v`, `git config --local --list`)
  - Runtime/tool inspection (`node -v`, `npm -v`, `pnpm -v`, `git --version`, `which corepack playwright agy`)
  - Antigravity customization guide review (`agy-customizations` docs)
  - Direct verification of all 10 Phase 0 files on disk and `git status`
- **Verification result**: All Phase 0 checks and file verifications passed. (Build/lint/unit tests are not yet applicable because `package.json` and app code are created in Phase 1.)

## 8. Current Implementation State

- **Implemented functionality**: Project governance, rules, Antigravity custom skills, architecture docs, aviation data policy, testing plan, and context handoff document (`CONTEXT.md`).
- **Incomplete functionality**: Application scaffold, domain modules, UI screens, calculations, envelope plotting, 2D simulator, scenarios, persistence, PDF reports, and automated test suites (Phases 1–10).
- **Existing UI screens**: None yet (Next.js scaffold begins in Phase 1).
- **Existing API functionality**: None yet.
- **Existing calculations**: None yet (specification documented; implementation scheduled for Phase 3).
- **Existing data models**: Conceptual design documented in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) (TypeScript + Zod schemas scheduled for Phase 2).
- **Existing tests**: None yet (strategy documented in [docs/TESTING.md](docs/TESTING.md); Vitest/RTL/Playwright setup begins in Phase 1/3).

## 9. Technical Decisions

- **ADR-001 (Package Manager = `npm`)**: `pnpm` and `corepack` are not installed, whereas `npm 11.19.0` is available. Using `npm` with `package-lock.json` avoids blocking Phase 1 and satisfies the fallback rule.
- **ADR-002 (Pure Domain Engine)**: Placing calculations and envelope math in `src/domain/` decoupled from React/DOM/storage ensures deterministic testing and single-source-of-truth values across UI and PDF exports.
- **ADR-003 (Polygonal CG Envelope & 4-State Evaluation)**: Supports weight-dependent CG boundaries and prevents missing data from ever reporting as compliant.
- **ADR-004 (`lb` / `in` MVP with Unit Metadata)**: Prevents mixed-unit math errors while keeping future `kg`/`mm` expansion clean.
- **ADR-005 (Local-First Persistence)**: Uses repository interfaces + `localStorage`/JSON in MVP, deferring database/auth until cloud accounts are genuinely needed.
- **ADR-006 (2D Simulator First)**: Delivers a reliable, responsive 2D SVG layout in Phase 6 before evaluating any 3D Three.js addition.
- **ADR-007 (Deferred PDF Library Selection)**: Avoids premature lock-in until Phase 9 compatibility verification against React/Next.js/Node 26.
- **ADR-008 (Minimal Antigravity Integrations)**: Uses workspace `.agents/` rules/skills plus built-in tools; avoids unnecessary external MCP servers or plugins.

*(Full rationale and alternatives are documented in [docs/DECISIONS.md](docs/DECISIONS.md).)*

## 10. Known Issues and Risks

- **Node.js `v26.7.0` Compatibility Risk**: The local machine runs `node v26.7.0`, which is newer than typical LTS baselines. Next.js, Tailwind CSS, Vitest, Playwright, and future PDF libraries must be verified on Node 26 during Phase 1 (and Phase 9).
- **`pnpm` Unavailable**: `pnpm` is not installed globally and `corepack` is absent; defaulting to `npm` unless the user installs `pnpm`.
- **Non-Empty Repo Scaffolding in Phase 1**: Because `CONTEXT.md`, `docs/`, and `.agents/` already exist at root, `create-next-app` must not overwrite or fail on an existing directory (scaffold in a clean temp subfolder or manually create `package.json`/config files cleanly, then verify `.gitignore`).
- **Sandbox Network & Browser Binary Constraints**: Installing npm packages (`npm install`) and Playwright headless browsers in Phase 1+ will require network access (outside the standard sandbox) with user approval when invoked.
- **No Existing Commits**: The repository currently has zero Git commits on `main` (`origin` -> `https://github.com/tamjid-ca/Aero_Balance.git`). Avoid destructive Git commands and do not push unless requested.
- **Aviation-Data Risk**: Must continuously guard against accidental inclusion of real aircraft specs without traceable `SourceReference` metadata, and prevent `NaN`/`Infinity` or premature rounding in calculations.

## 11. User Decisions and Requirements

- **Educational-Only Scope**: AeroBalance is strictly an educational simulator—never operational flight-release/airworthiness software; fictional demo data must be clearly labeled; real aircraft specs require traceable documentation and must never be fabricated.
- **Core Math**: `Moment = Weight * Arm`, `Total Weight = Empty Weight + Sum(Additional Load Weights)`, `Total Moment = Empty Moment + Sum(Additional Load Moments)`, `CG = Total Moment / Total Weight`.
- **Units**: MVP uses `lb` and `in` (with future `kg` and `mm` possibility); prevent mixed units; support negative arms cleanly.
- **Target Stack**: Next.js App Router, TypeScript strict mode, Tailwind CSS, shadcn/ui, Lucide icons, React Hook Form, Zod, Recharts, 2D aircraft layout first, Vitest + RTL + Playwright, ESLint + Prettier, PDF report generation.
- **Checkpoint Protocol**: Strict one-checkpoint-per-session execution driven by `CONTEXT.md` and resumed via `Continue from CONTEXT.md`.

## 12. Open Questions

### Blocking Questions
- None. Phase 1 has clear defaults and can proceed immediately upon `Continue from CONTEXT.md`.

### Non-Blocking Questions
1. **Package Manager Confirmation**: `pnpm` is not installed in the current environment (`npm 11.19.0` is available). Phase 1 will use `npm` (`package-lock.json`) by default unless you install `pnpm` beforehand and prefer `pnpm`.
2. **Fictional Demo Profile Scope (for Phase 2)**: For the initial MVP demonstration aircraft, would you prefer starting with one clearly fictional general-aviation trainer profile (e.g., 4-seat single-engine demo) or two contrasting fictional profiles (e.g., a light trainer plus a small utility/cargo demo)? *(Default if unanswered: start with one well-structured fictional 4-seat trainer demo profile in Phase 2, keeping the profile system open for additional fictional/user-documented profiles.)*

### Optional Future Suggestions
- Consider adding a dedicated light/high-contrast print preview mode alongside the PDF export in Phase 9 for classroom handouts.
- Consider adding a lightweight unit-conversion reference sheet in the Educational Guide (`/guide`) prior to full metric-mode support.

## 13. Next Action

- **Next checkpoint ID**: PHASE 1 – Project scaffold and design system
- **Objective**: Initialize the Next.js (App Router) + TypeScript (`strict: true`) + Tailwind CSS + shadcn/ui application shell, configure ESLint, Prettier, Vitest baseline, `.gitignore`, design tokens (deep navy, neutral light surfaces, cyan/blue accents), typography, responsive desktop/mobile navigation skeleton, and persistent educational-use banner.
- **Starting files or modules**:
  - `package.json`, `package-lock.json`, `.gitignore`, `tsconfig.json`, `next.config.ts`
  - `eslint.config.*`, `.prettierrc`, `vitest.config.ts`
  - `src/app/layout.tsx`, `src/app/page.tsx`, `src/app/globals.css`
  - `src/components/layout/` (App shell, sidebar/header nav, mobile drawer/nav, educational notice banner)
  - `src/components/ui/` (initial shadcn/ui primitives)
- **Prerequisites**:
  - Network access / user approval if `npm install` needs to fetch packages outside the offline sandbox.
  - Preserve existing `CONTEXT.md`, `docs/`, and `.agents/` untouched when initializing Next.js.
- **Acceptance criteria**:
  - Next.js dev/production server runs cleanly on local Node environment (`v26.7.0` verified).
  - TypeScript `strict: true` passes (`npm run typecheck`).
  - ESLint and Prettier pass (`npm run lint`, `npm run format:check`).
  - Production build succeeds (`npm run build`).
  - Main navigation and dashboard skeleton render responsively on desktop and mobile viewports with the educational-use notice visible.
- **Known dependencies**: Next.js, React, TypeScript, Tailwind CSS, shadcn/ui dependencies (`clsx`, `tailwind-merge`, `lucide-react`, Radix primitives as needed), ESLint, Prettier, Vitest.

## 14. Change History

- **2026-12-17 (PHASE 0)**: Initialized repository foundation—inspected empty Git workspace and local environment (`node v26.7.0`, `npm 11.19.0`, `git 2.54.0`, no `pnpm`), inspected Antigravity rules/skills/plugins, created `.agents/rules/aerobalance-project-rules.md`, created 3 custom skills under `.agents/skills/`, authored 5 project docs under `docs/`, and initialized `CONTEXT.md` ready for Phase 1.
