# AeroBalance – System Architecture

## 1. Architectural Principles

1. **Strict Separation of Concerns**: Pure mathematical, aviation-domain, and envelope-validation logic must live independently of React components, Next.js runtime APIs, and browser persistence.
2. **Single Source of Truth for Calculations**: Every displayed weight, arm, moment, CG, and validation status in the calculator, 2D simulator, scenario comparison, and PDF report must originate from the domain engine.
3. **Fail-Safe Numeric & Domain Guards**: Guard against `NaN`, `Infinity`, division by zero, mixed units, and missing operating limits before values reach the UI or exports.
4. **Adapter-Based Persistence**: Storage mechanisms are hidden behind TypeScript repository interfaces so local storage can later be swapped or extended with a backend database without rewriting domain or UI code.

## 2. Logical Directory Structure (Planned for Phase 1+)

```text
src/
├── app/                      # Next.js App Router pages & layout shell
│   ├── layout.tsx            # Global shell, theme, navigation, educational notice
│   ├── page.tsx              # Operations-style educational dashboard
│   ├── aircraft/             # Aircraft profiles & station/envelope config
│   ├── calculator/           # Interactive weight & balance calculator
│   ├── simulator/            # 2D interactive loading layout
│   ├── envelope/             # Dedicated CG envelope inspection view
│   ├── scenarios/            # Scenario management & comparison
│   ├── reports/              # PDF report preview & export
│   ├── settings/             # App preferences & data import/export
│   └── guide/                # Educational W&B concepts & terminology guide
├── domain/                   # PURE TypeScript domain modules (zero React/DOM/storage)
│   ├── aircraft/             # Profile types, Zod schemas, source metadata, demo presets
│   ├── loading/              # Loading items, categories, configuration helpers
│   ├── calculations/         # Moment, weight, CG, unit guards, display formatters
│   ├── envelope/             # Polygon geometry, weight checks, 4-state evaluator
│   └── scenarios/            # Immutable cloning & scenario comparison calculations
├── persistence/              # Storage contracts & adapters (localStorage, JSON serialization)
├── reports/                  # PDF report view-model builder & PDF renderer adapter
├── components/               # Reusable UI components
│   ├── ui/                   # shadcn/ui primitives
│   ├── layout/               # Sidebar, top bar, mobile nav, disclaimer banner
│   ├── aircraft/             # Profile forms, source reference editor, station editor
│   ├── calculator/           # Loading table, item inputs, summary metrics
│   ├── envelope/             # Recharts CG envelope plot & validation breakdown
│   ├── simulator/            # 2D SVG aircraft diagram & interactive load controls
│   ├── scenarios/            # Scenario cards & comparison table
│   └── common/               # Status badges (icon+text), demo-data warnings, unit labels
└── lib/                      # Generic UI helpers (e.g., Tailwind cn utility)
```

*(Any structural deviation made during Phase 1+ must be documented here and in `CONTEXT.md`.)*

## 3. Core Data Flow

```text
User Input (Form / 2D Simulator / Scenario Selector)
   │
   ▼  Validated via Zod + React Hook Form
AircraftProfile + LoadingConfiguration
   │
   ▼  Passed to pure functions in src/domain/calculations/
CalculationResult (itemMoments, emptyMoment, totalWeight, totalMoment, cg, status)
   │
   ▼  Passed alongside AircraftProfile limits & polygon to src/domain/envelope/
EvaluationResult (calculationState, weightLimitState, cgEnvelopeState, dataAvailabilityState, reasons)
   │
   ├──► Dashboard / Calculator UI / Status Badges
   ├──► Recharts CG Envelope Plot
   ├──► 2D Loading Simulator Visual Sync
   ├──► Scenario Comparison Engine (src/domain/scenarios/)
   └──► Report View-Model & PDF Generator (src/reports/)
```

## 4. Key Domain Interfaces (Conceptual Design)

- **`MeasurementUnits`**: `{ weight: 'lb', arm: 'in', moment: 'lb-in' }` (extensible to `'kg' | 'mm' | 'kg-mm'`).
- **`DataClassification`**: `'demonstration' | 'user_documented'` — enforces visible demo labeling vs traceable documentation.
- **`SourceReference`**: `{ documentTitle, issuingAuthority, revisionOrDate, pageOrSection, aircraftModelVariant, applicabilityNotes }`.
- **`LoadingStation`**: `{ id, name, category: 'seat' | 'baggage' | 'cargo' | 'fuel' | 'other', arm, maxWeight?, layoutSlot? }`.
- **`CgEnvelopeVertex`**: `{ cg: number, weight: number }` — ordered vertices forming a closed non-degenerate polygon.
- **`AircraftProfile`**: Identity, classification, optional `SourceReference`, unit system, datum description, basic empty weight + authoritative empty arm/moment, max weight limits (`maxRampWeight`, `maxTakeoffWeight`, `maxLandingWeight`, `maxZeroFuelWeight`), stations, and optional envelope polygon(s).
- **`EvaluationResult`**: Explicitly separates:
  1. `calculationStatus`: `'valid' | 'invalid_input' | 'invalid_total_weight' | 'unit_mismatch'`
  2. `weightEvaluation`: `'within_limits' | 'exceeds_limit' | 'unavailable'`
  3. `envelopeEvaluation`: `'inside_envelope' | 'outside_envelope' | 'unavailable'`
  4. `reasons`: structured diagnostic messages explaining exact exceedances or missing source data.

## 5. Persistence & Reporting Boundaries

- **Persistence (`src/persistence/`)**: Stores serialized `AircraftProfile[]`, `LoadingScenario[]`, and app settings under versioned schema keys so corrupted or outdated local data fails safely with user-visible recovery options.
- **Reporting (`src/reports/`)**: Consumes immutable snapshots of `AircraftProfile`, `LoadingConfiguration`, `CalculationResult`, and `EvaluationResult`—never recalculating independently in PDF templates—and embeds mandatory educational notices and data source/demo stamps.
