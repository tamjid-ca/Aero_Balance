---
description: Core engineering, aviation-data safety, architecture, testing, and checkpoint rules for AeroBalance.
---

# AeroBalance Project Rules

All contributors and agents working in this repository must follow these rules without exception.

## 1. TypeScript and Code Quality

- **Strict Mode**: TypeScript `strict: true` is mandatory. Avoid `any`; model unknown inputs explicitly and validate with Zod before narrowing.
- **Linting and Formatting**: Code must pass ESLint, Prettier, and `tsc --noEmit` before any checkpoint is marked complete.
- **Small, Modular Code**: Keep functions single-purpose with shallow nesting and explicit types. Avoid duplicated logic by extracting shared helpers.
- **No Unnecessary Dependencies**: Evaluate existing built-in capabilities and maintenance status before adding any npm package. Do not introduce 3D libraries (`three`, `@react-three/fiber`) during the 2D MVP.

## 2. Architecture and Separation of Concerns

- **Pure Domain Layer (`src/domain/`)**: Calculations, unit utilities, loading models, CG envelope validation, and scenario comparison logic must have **zero imports** from React, Next.js UI/server APIs, DOM APIs, or persistence adapters.
- **Persistence Isolation (`src/persistence/`)**: Storage adapters (`localStorage`, JSON import/export, or future backend repositories) must stay decoupled from `src/domain/` and must never mutate calculation semantics.
- **UI Layer (`src/app/`, `src/components/`)**: Use reusable, accessible components. Never duplicate or hardcode calculation results in JSX; derive all displayed weights, moments, CG values, and validation statuses from the domain engine.
- **Naming Conventions**: Use `kebab-case` for file names (except Next.js special route files), `PascalCase` for React components and TypeScript types/interfaces, and `camelCase` for functions and variables.

## 3. Aviation Data Integrity and Educational Limitations

- **Educational Simulator Only**: AeroBalance is strictly an educational and demonstration tool—never an operational flight-release, dispatch, or airworthiness certification tool.
- **Zero Fabricated Aircraft Data**: NEVER invent real-world aircraft POH/AFM limits, empty weights, station arms, fuel quantities, or CG envelopes.
- **Clear Fictional Demo Labeling**: Any bundled example aircraft must use clearly fictional identifiers, carry explicit `demonstration` metadata, and show visible sample-data badges in the UI and exported reports.
- **Source Traceability**: Aircraft-specific operating limits entered for real aircraft models must carry traceable `SourceReference` metadata (document title, issuing authority/publisher, revision/date, page/section, model/variant, applicability notes).
- **No False-Positive Compliance**: Distinguish calculation completion, weight-limit evaluation, CG-envelope evaluation, and unavailable source data. Missing or incomplete limits/envelope data must report an "unable to evaluate" status—never "within limits" or "approved/airworthy."
- **Polygonal CG Envelopes**: Support weight-varying polygonal `(cg, weight)` envelopes; never extrapolate outside supplied vertices.

## 4. Calculation Invariants and Testing

- **Formulas**:
  - `Moment = Weight * Arm`
  - `Total Weight = Empty Weight + Sum(Additional Load Weights)`
  - `Total Moment = Empty Moment + Sum(Additional Load Moments)`
  - `CG = Total Moment / Total Weight`
- **Numeric Safety**: Preserve full internal floating-point precision; apply rounding only in display/report formatters. Never allow `NaN`, `Infinity`, or `-Infinity` to reach the UI or reports.
- **Unit Consistency**: Enforce compatible units and a single datum per calculation. Prevent mixed-unit operations explicitly.
- **Mandatory Test Coverage**: Every calculation, validation, unit conversion, and envelope function requires unit tests in Vitest (including edge cases: empty loads, zero weight, negative arms, fractional values, large numbers, floating-point precision, and invalid inputs).

## 5. UI/UX, Accessibility, and Security

- **Design Language**: Professional aviation operations dashboard aesthetic (deep navy, neutral light surfaces, cyan/blue accents), responsive across mobile, tablet, and desktop.
- **Accessibility**: Semantic HTML, full keyboard navigation, explicit `<label>` associations, readable error messages, mobile touch targets `>= 44px`, and status indicators that never rely on color alone (always pair color with icons and text).
- **Security**: Validate all inputs with Zod on the client and independently on any server endpoint/action. Never log or commit credentials, API keys, tokens, or `.env` files.

## 6. Documentation and Checkpoint Continuity

- **Document Key Decisions**: Record architectural and stack decisions in `docs/DECISIONS.md` and keep `docs/` aligned with implementation.
- **Checkpoint Discipline**: Complete only one checkpoint per session, verify all deliverables before completion, update `CONTEXT.md` accurately, and stop for user confirmation.
