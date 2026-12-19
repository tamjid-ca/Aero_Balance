# AeroBalance – Testing & Verification Strategy

## 1. Current Status (Phase 10)

Static analysis, formatting, pure domain unit tests (`aircraft`, `loading`, `calculations`, `envelope`, `scenarios`), decoupled persistence unit tests (`src/persistence/`), PDF report model & binary tests (`src/reports/`), simulator projection tests, React Testing Library (`jsdom`) integration tests (`/calculator`, `/envelope`, `/simulator`, `/scenarios`, `/settings`, `/reports`), and Playwright desktop/mobile browser E2E suites (`e2e/`) are all active and verified (**TypeScript `tsc --noEmit`**, **Next.js `next typegen`**, **ESLint**, **Prettier**, **Vitest**, **`@testing-library/react`**, and **`@playwright/test`**).

## 2. Testing Pyramid & Tools

| Layer | Tooling | Target Scope | Phase Introduced |
|---|---|---|---|
| **Static Analysis** | TypeScript (`tsc --noEmit`), ESLint, Prettier | Strict typing, imports, formatting, accessibility lint rules | Phase 1 |
| **Domain Unit Tests** | Vitest | Pure math, unit guards, formatting, Zod schemas, polygon envelope validation, scenario diffs | Phase 2–3 |
| **Component Tests** | Vitest + React Testing Library | Calculator forms, error states, accessibility labels, status indicators | Phase 4–5 |
| **End-to-End (E2E)** | Playwright (`@playwright/test`) | Interactive calculator, envelope chart state, 2D simulator sync, scenarios, persistence, PDF export, mobile/desktop viewports | Phase 6–10 |
| **Production Build** | `npm run build` | Next.js App Router bundle integrity and SSR/client boundary verification | Phase 1+ |

## 3. Standard Commands (Active in Phase 1+)

- `npm run dev` — Start local Next.js development server.
- `npm run lint` — Run ESLint checks (`eslint-config-next` + `eslint-config-prettier`).
- `npm run format` — Format code with Prettier.
- `npm run format:check` — Verify Prettier formatting.
- `npm run typecheck` — Run `next typegen && tsc --noEmit` in strict mode.
- `npm run test` — Run Vitest unit tests (`vitest.config.mts`).
- `npm run test:e2e` — Run Playwright desktop & mobile browser E2E test suites (`e2e/*.spec.ts`).
- `npm run build` — Create and verify Next.js production build.

## 4. Mandatory Calculation & Envelope Test Matrix (Phase 3 & Phase 5)

Every calculation or envelope change must keep passing independent test cases covering:

1. **Standard Multi-Station Loading**: Empty aircraft + front occupants + rear passengers + baggage + cargo + fuel -> exact hand-verified moments, total weight, total moment, and CG.
2. **Empty Loading Configuration**: Zero additional loading items -> totals match basic empty aircraft values.
3. **Zero & Non-Positive Weight Safety**: `totalWeight === 0` or negative weight inputs -> returns structured invalid-weight error state (`cg: null`), never `NaN` or `Infinity`.
4. **Invalid Numeric Inputs**: `NaN`, `Infinity`, `-Infinity`, malformed strings -> rejected cleanly with clear explanation.
5. **Unit Consistency**: Mixed units (e.g., `kg` item on an `lb` aircraft) -> explicitly rejected before summing.
6. **Negative & Zero Arms**: Items forward of datum (`arm < 0`) and on datum (`arm === 0`) -> produce signed moments and shift CG forward accurately.
7. **Fractional Values**: Decimal weights and arms (`123.45 lb * 41.25 in`) -> retain full internal precision before display rounding.
8. **Large Transport-Scale Values**: Weights `>= 100,000 lb` and large moments -> accurate without rounding artifacts or formatting overflow.
9. **Floating-Point Precision**: Known IEEE-754 edge cases (`0.1 + 0.2`, equal opposite moments canceling to `0` CG) -> no false validation drift.
10. **CG Envelope Geometry**:
    - Point strictly inside convex and concave polygons.
    - Point outside forward limit, outside aft limit, above max weight, and below minimum envelope weight.
    - Exact polygon vertex and edge points handled deterministically via epsilon tolerance.
    - Missing, `< 3` vertex, or zero-area degenerate envelopes -> return `"unavailable"` evaluation status, never a false pass.
11. **Metric Units & Global Display Formatting**:
    - Native `METRIC_UNITS` (`kg`, `mm`, `kg-mm`) aircraft profile calculations and Zod schema enforcement (while rejecting mixed units such as `kg` with `in`).
    - Exact international conversion (`POUNDS_TO_KILOGRAMS`, `INCHES_TO_MILLIMETERS`, `POUND_INCHES_TO_KILOGRAM_MILLIMETERS`), input round-tripping without precision drift, and Metric PDF report generation.

## 5. Browser & Accessibility Verification Checklist (UI Phases)

- Verify desktop (`1280x800+`) and mobile (`375x812`) viewports without horizontal overflow.
- Verify interactive controls via keyboard navigation (`Tab`, `Enter`, `Space`, arrow/select focus).
- Verify loading status indicators combine text + icon + visual contrast (never color alone).
- Verify no `NaN`, `Infinity`, or uncaught console errors appear during invalid or empty input entry.
- Verify global Imperial/Metric unit menu switching, global decimal precision, beginner glossary tooltips, and `DatePicker` controls work cleanly in browser E2E (`e2e/desktop.spec.ts` and `e2e/mobile.spec.ts`).
