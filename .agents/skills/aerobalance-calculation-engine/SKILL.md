---
name: aerobalance-calculation-engine
description: >-
  Guides implementation and testing of AeroBalance's pure weight, moment, CG, unit-safety, and
  CG-envelope geometry functions. Use when building or modifying calculations, validation,
  formatting, or unit tests under src/domain/.
---

# AeroBalance Calculation Engine Standards

Implement all mathematical and envelope evaluation code as pure, deterministic, UI-independent TypeScript modules.

## 1. Architectural Isolation

- Place calculation modules under `src/domain/calculations/` and envelope validation under `src/domain/envelope/`.
- Never import React, Next.js, DOM APIs, browser storage, or formatting-only UI components into calculation modules.
- Treat all input arguments as immutable; return new typed result objects.

## 2. Core Mathematical Specifications

For a compatible unit system (`lb` / `in` -> `lb-in` in MVP):
1. **Empty Moment**:
   - If empty arm is authoritative: `emptyMoment = emptyWeight * emptyArm`
   - If empty moment is authoritative (and `emptyWeight > 0`): `emptyArm = emptyMoment / emptyWeight`
2. **Item Moment**: `itemMoment = itemWeight * itemArm`
3. **Total Weight**: `totalWeight = emptyWeight + sum(items.map(i => i.weight))`
4. **Total Moment**: `totalMoment = emptyMoment + sum(items.map(i => i.moment))`
5. **Center of Gravity**:
   - Valid only when `Number.isFinite(totalWeight) && totalWeight > 0 && Number.isFinite(totalMoment)`
   - `cg = totalMoment / totalWeight`

## 3. Numerical Safety and Precision Rules

- **No Premature Rounding**: Retain full IEEE-754 floating-point precision through all intermediate moments, sums, and CG division. Apply rounding (`toFixed` / `Intl.NumberFormat`) **only** inside dedicated display/report formatters.
- **Zero `NaN` or `Infinity` Leaks**: Guard every input and division against `NaN`, `Infinity`, `-Infinity`, and `totalWeight <= 0`. Return structured validation/error states rather than throwing uncaught exceptions or returning invalid numbers.
- **Unit Consistency**: Tag aircraft configurations and loading inputs with explicit unit identifiers; reject mixed-unit inputs before computing totals.
- **Signed Arm Support**: Support negative, zero, and positive arms without clamping or sign distortion.

## 4. Envelope Geometry Rules

- **Polygon Validation**: Verify the envelope defines at least 3 finite `(cg, weight)` points and has non-zero polygon area before running boundary tests.
- **Boundary Precision**: Treat points on polygon edges or vertices consistently using a documented small tolerance (e.g., `EPSILON = 1e-9`) so floating-point arithmetic does not misclassify exact boundary points.
- **Independent Checks**: Evaluate overall weight limits (and per-station limits where defined) separately from polygonal CG envelope containment, and report explicit reasons for any exceedance (e.g., overweight, forward of limit, aft of limit).

## 5. Mandatory Vitest Coverage Matrix

Every calculation or envelope change must include passing unit tests covering:
- Standard multi-station loading (passengers, baggage, cargo, fuel).
- Empty loading configuration (zero additional items).
- Zero or non-positive total weight (`totalWeight === 0`, negative inputs).
- Invalid inputs (`NaN`, `Infinity`, missing/mismatched units, negative station weight).
- Negative and zero arms relative to datum.
- Fractional weights and arms (`0.25`, `12.345`).
- Large transport-scale values (e.g., `100,000+ lb`) without overflow or precision loss.
- Floating-point precision cases (e.g., `0.1 + 0.2`, symmetric forward/aft cancellation).
- Envelope boundary cases: strictly inside, strictly outside forward, strictly outside aft, strictly above max weight, strictly below min envelope weight, exact vertex, exact edge, and missing/degenerate polygon (`< 3` points).
