---
name: aerobalance-aviation-domain
description: >-
  Enforces aircraft weight-and-balance domain accuracy, source traceability, CG envelope rules,
  and educational safety disclaimers. Use when designing or reviewing aircraft profiles, stations,
  loading items, CG envelopes, educational copy, or PDF reports.
---

# AeroBalance Aviation Domain Standards

Apply these domain and safety invariants across data models, UI copy, validation logic, and reports.

## 1. Core Weight and Balance Terminology

- **Datum**: A fixed vertical reference plane perpendicular to the aircraft's longitudinal axis from which all horizontal arms are measured (e.g., firewall, nose tip, or wing leading edge).
- **Arm (Station)**: Longitudinal distance from the datum (`in` for MVP; future `mm`). Positive values are aft of the datum; negative values are forward of the datum and are physically valid when the datum is aft of the nose or forward compartment.
- **Weight**: Load mass/force applied at a station (`lb` for MVP; future `kg`).
- **Moment**: Rotational tendency about the datum: `Moment = Weight * Arm` (`lb-in` for MVP).
- **Basic Empty Weight (BEW) & Empty Moment**: Baseline aircraft weight and moment prior to variable payload/usable fuel, configured via empty weight plus empty arm or empty moment.
- **Center of Gravity (CG)**: Longitudinal balance point where total aircraft weight acts: `CG = Total Moment / Total Weight`.
- **Loading Stations**: Named positions on the aircraft (pilot/front seats, passenger rows, baggage compartments, cargo zones, fuel tanks) with defined arms and optional documented station weight limits.
- **CG Envelope**: A two-dimensional operating boundary plotting Weight against CG position—commonly a closed polygon whose forward and aft limits vary with weight.

## 2. Educational Limitation and Non-Fabrication Policy

- **Non-Operational Tool**: AeroBalance is strictly an educational simulator. Never state or imply that an aircraft is airworthy, legal, or approved for flight based on application outputs.
- **Never Invent Real Aircraft Specs**: Do not populate real-world aircraft models (e.g., Cessna, Piper, Beechcraft, Cirrus, Boeing, Airbus) with guessed or memory-derived POH/AFM empty weights, station arms, fuel limits, or CG envelopes.
- **Demonstration Data Labeling**: Bundled sample profiles must use obviously fictional designations, carry `dataClassification: "demonstration"`, and display clear `"FICTIONAL DEMONSTRATION DATA — NOT FOR FLIGHT"` indicators in the UI and exported PDF reports.
- **Source Traceability**: Real aircraft profiles supplied by users must store `SourceReference` metadata:
  - `documentTitle`
  - `issuingAuthority`
  - `revisionOrDate`
  - `pageOrSection`
  - `aircraftModelVariant`
  - `applicabilityNotes`

## 3. Envelope and Limit Validation Rules

- **Polygonal Boundary Modeling**: Represent CG envelopes as ordered `(cg, weight)` coordinate pairs forming a closed polygon—never collapse a weight-varying envelope into generic static min/max CG numbers.
- **No Extrapolation**: Never extrapolate outside the configured polygon vertices or assume limits above maximum or below minimum envelope weights.
- **Separate Four Evaluation States**: Always report these independently:
  1. **Calculation Completed**: Mathematical totals (`totalWeight`, `totalMoment`, `cg`) computed safely.
  2. **Weight Limits Evaluated**: Checked against configured max weights (and station limits if present).
  3. **CG Envelope Evaluated**: Checked against configured polygon boundary.
  4. **Cannot Evaluate (Missing Data)**: Required limit or envelope source data is absent or invalid.
- **No False Positives**: If envelope or weight-limit data is missing, incomplete, or unverified, evaluation MUST state that compliance cannot be determined.

## 4. Domain Review Checklist

Before completing any domain, UI, or reporting change, verify:
- [ ] All units and datum references are explicit and consistent across empty aircraft, stations, and envelope.
- [ ] Negative arms work properly and are labeled clearly relative to the datum.
- [ ] Fictional sample profiles are unmistakably marked as demonstration-only.
- [ ] No real aircraft specifications were fabricated.
- [ ] Educational-use disclaimer appears prominently in UI and reports.
- [ ] Missing envelope/limit data produces an "unable to evaluate" state, not a pass.
