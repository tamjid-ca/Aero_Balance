# AeroBalance – Architecture & Technical Decisions

This log captures key architectural decisions (ADRs) made across checkpoints.

---

## ADR-001: Package Manager Selection (`npm`)

- **Status**: Accepted (Phase 0)
- **Context**: The project specifies `pnpm` when available and `npm` otherwise, without mixing package managers. Environment inspection showed `node v26.7.0` and `npm 11.19.0` installed, while neither `pnpm` nor `corepack` is installed.
- **Decision**: Standardize on `npm` with `package-lock.json` for project scaffolding and dependency management.
- **Alternatives Considered**: Asking the user to install `pnpm` before Phase 1.
- **Consequences**: Zero setup friction using already-installed tooling. Can be revisited only if the user installs `pnpm` before Phase 1 starts.

## ADR-002: Pure TypeScript Domain Engine (`src/domain/`)

- **Status**: Accepted (Phase 0)
- **Context**: Weight, moment, CG, and envelope checks are safety-critical educational computations that must be reused identically across the calculator, 2D simulator, scenario comparisons, and PDF reports.
- **Decision**: Isolate all math, unit checks, schemas, and polygon envelope validation in pure TypeScript modules under `src/domain/` with zero React, DOM, Next.js, or storage imports.
- **Alternatives Considered**: Computing totals inside React hooks/components or form state handlers.
- **Consequences**: Enables deterministic Vitest unit testing independent of UI rendering and guarantees consistent numbers across every view and export.

## ADR-003: Polygonal CG Envelope & Four-State Evaluation Model

- **Status**: Accepted (Phase 0)
- **Context**: Real aircraft CG envelopes vary non-linearly with weight (often tapered forward limits at higher weights), and missing operating limits must never yield false compliance.
- **Decision**: Model CG envelopes as ordered `(cg, weight)` polygons and separate evaluation into four independent dimensions: calculation completion, weight-limit evaluation, CG-envelope evaluation, and missing-data unavailability.
- **Alternatives Considered**: Two scalar `minCg` / `maxCg` bounds and a single boolean `isValid`.
- **Consequences**: Prevents oversimplified envelope errors and ensures missing source data explicitly renders an "Unable to Evaluate" state rather than a false pass.

## ADR-004: MVP Unit System (`lb` / `in`) with Explicit Unit Tagging

- **Status**: Accepted (Phase 0)
- **Context**: The MVP targets `lb` and `in`, with metric (`kg` and `mm`) planned as a future enhancement.
- **Decision**: Tag aircraft profiles, loading items, and envelope coordinates with explicit measurement unit metadata (`lb`, `in`, `lb-in`) from Phase 2 onward, enforcing unit compatibility in the calculation engine.
- **Alternatives Considered**: Untyped raw numbers assuming `lb`/`in` everywhere.
- **Consequences**: Prevents silent mixed-unit bugs immediately and prepares clean extension points for future metric conversion.

## ADR-005: Local-First Persistence for Educational MVP

- **Status**: Accepted (Phase 0)
- **Context**: The educational MVP focuses on interactive simulation without requiring user accounts, multi-device sync, or cloud infrastructure.
- **Decision**: Implement local persistence (`localStorage` + JSON import/export) behind a decoupled repository interface in Phase 8; defer MongoDB/PostgreSQL and authentication until cloud accounts are actually needed.
- **Alternatives Considered**: Provisioning MongoDB and authentication from Phase 1.
- **Consequences**: Faster, lower-cost, zero-credential local operation while maintaining clean abstraction boundaries for future backend storage.

## ADR-006: 2D Interactive Simulator Before Any 3D Visualization

- **Status**: Accepted (Phase 0)
- **Context**: 3D loading models add heavy bundle size, WebGL fragility, and testing complexity.
- **Decision**: Build a clean, synchronized 2D SVG aircraft loading layout in Phase 6 and defer Three.js / React Three Fiber until post-MVP evaluation confirms clear educational value.
- **Alternatives Considered**: Introducing React Three Fiber in the initial simulator.
- **Consequences**: Higher accessibility, clearer station labeling, simpler mobile responsiveness, and straightforward Playwright verification.

## ADR-007: Defer PDF Library Lock-In to Phase 9 Compatibility Check

- **Status**: Accepted (Phase 0)
- **Context**: Node `v26.7.0` and upcoming Next.js/React versions can affect PDF library compatibility (`@react-pdf/renderer`, `jspdf`, or HTML-to-PDF rendering).
- **Decision**: Design a library-agnostic `ReportDocumentModel` in `src/reports/` and benchmark candidate PDF libraries against official docs and the active React/Next.js/Node runtime at the start of Phase 9.
- **Alternatives Considered**: Picking a PDF dependency prematurely in Phase 0.
- **Consequences**: Keeps Phase 1–8 dependencies lean and avoids refactoring if a PDF library has peer-dependency issues with React 19 / Node 26.

## ADR-008: Antigravity Workspace Customizations & Minimal Integrations

- **Status**: Accepted (Phase 0)
- **Context**: Antigravity supports workspace rules, skills, plugins, and MCP servers. Currently no MCP servers are attached, and built-in tools (`run_command`, `read_file`, `search_web`, etc.) cover workspace needs.
- **Decision**: Create `.agents/rules/aerobalance-project-rules.md` and three focused `.agents/skills/` (`aerobalance-checkpoint-workflow`, `aerobalance-aviation-domain`, `aerobalance-calculation-engine`). Defer installing optional MCP servers unless a concrete workflow bottleneck emerges; use `@playwright/test` locally for browser E2E testing.
- **Alternatives Considered**: Installing external MCP servers (GitHub, Docs, DB) upfront.
- **Consequences**: Keeps the toolchain simple, reproducible, credential-free, and fully functional inside the repository.

## ADR-009: Next.js 16.5.3 Baseline, Offline Typography, and Typegen Check

- **Status**: Accepted (Phase 1)
- **Context**: Next.js `16.5.3` uses `@tailwindcss/turbopack` (`4.3.3`), `cacheComponents: true`, and generated route helpers (`LayoutProps<'/'>`) via `next typegen`. Meanwhile, `next/font/google` requires outbound access to `fonts.googleapis.com` at build time, which fails in offline or restricted environments, and Turbopack child-process evaluation requires loopback TCP connections (`127.0.0.1`).
- **Decision**:
  1. Use deterministic local CSS font stacks (`--font-aero-sans`, `--font-aero-mono`) in `src/app/globals.css` rather than `next/font/google`.
  2. Configure `"typecheck": "next typegen && tsc --noEmit"` in `package.json` per Next.js 16 documentation.
  3. Keep `vitest.config.mts` in ESM `.mts` syntax with `import.meta.dirname` to avoid Vite CommonJS deprecation warnings.
- **Alternatives Considered**: Keeping `next/font/google` or disabling Turbopack defaults.
- **Consequences**: Offline/deterministic builds succeed without external font network requests, `tsc --noEmit` validates Next 16 route types cleanly, and Turbopack production builds remain standard (requiring loopback socket permission outside restricted sandboxes).

## ADR-010: jsPDF + jspdf-autotable for Educational PDF Generation

- **Status**: Accepted (Phase 9)
- **Context**: Closing ADR-007 on Next.js `16.5.3`, React `19.3.1`, and Node `26.7.0`. `@react-pdf/renderer` ships a custom React reconciler and Yoga layout runtime that couples tightly to React internals and browser canvas/WASM setup, whereas `jsPDF 4.2.1` + `jspdf-autotable 5.0.9` operate as pure TypeScript libraries independent of React and execute cleanly both in client event handlers and directly inside Vitest Node tests.
- **Decision**: Use `jspdf` (`^4.2.1`) and functional `autoTable(doc, options)` from `jspdf-autotable` (`^5.0.9`) consuming a decoupled `ReportDocumentModel` built in `src/reports/report-model.ts`, drawing vector CG envelope boundaries via native PDF path primitives (`moveTo`/`lineTo`/`close`/`fillStroke`).
- **Alternatives Considered**: `@react-pdf/renderer` and HTML-to-canvas DOM snapshotting (`html2canvas`).
- **Consequences**: Zero React 19 reconciler coupling, native crisp vector charts and automatic multi-page tables without raster blur, direct binary verification in Vitest, and clean print CSS support on `/reports`.

## ADR-011: Native Metric Units, Global Precision, Beginner Tooltips & Full shadcn/ui Shell

- **Status**: Accepted (Phase 11)
- **Context**: Learners frequently study in Metric SI (`kg`, `mm`, `kg-mm`) alongside Imperial (`lb`, `in`, `lb-in`), want global decimal precision control across all workspaces instead of reports only, need plain-English variable/field tooltips for non-technical backgrounds, and requested complete shadcn/ui layout/navigation primitives (`Sidebar`, `DropdownMenu`, `Tooltip`, `HoverCard`, `Skeleton`, `Calendar` + `Popover` `DatePicker`, and typography helpers). Because the user specified `(3D simulator or Metric units kg / mm)` as an alternative and AeroBalance checkpoint protocol completes one cohesive milestone at a time, Metric units + Global precision + Beginner tooltips + shadcn/ui shell became Phase 11, while optional Three.js 3D cabin visualization remains cleanly queued as Phase 12.
- **Decision**:
  1. Support coherent `IMPERIAL_UNITS` (`lb`, `in`, `lb-in`) and `METRIC_UNITS` (`kg`, `mm`, `kg-mm`) natively in `src/domain/aircraft/` and `src/domain/calculations/` via discriminated Zod/TypeScript unions while still strictly blocking mixed-unit inputs before summation.
  2. Preserve full internal IEEE-754 precision during calculation and apply international conversion (`0.45359237`, `25.4`) and rounding strictly inside pure display/input adapters (`display-units.ts` + `useUnitFormatters`) honoring global `unitSystem`, `weightPrecisionDecimals`, and `cgPrecisionDecimals`.
  3. Adopt shadcn/ui `Sidebar` (collapsible icon rail + mobile drawer + `SidebarTrigger`), header `DropdownMenu` controls, `Tooltip`/`HoverCard` backed by a centralized plain-English glossary (`src/lib/aviation-glossary.ts`), `Skeleton` placeholders, typography helpers, and accessible `DatePicker` (`react-day-picker` + `date-fns`) on `/aircraft` and `/reports`.
- **Alternatives Considered**: Mutating stored aircraft profiles in place when toggling global display units (rejected because repeated conversions risk rounding drift).
- **Consequences**: Switching `lb/in <-> kg/mm` or decimal precision never drifts underlying profile values, and component tests can consume `useDisplayPreferences()` safely with fallback defaults even when rendered outside `SettingsProvider`.


