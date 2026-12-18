# AeroBalance – Aviation Data Policy

## 1. Educational Use and Non-Operational Limitation

AeroBalance is designed **solely for educational demonstration, classroom instruction, and conceptual weight-and-balance training**.

- AeroBalance is **not** certified flight-planning, dispatch, load-sheet, or airworthiness software.
- Calculations produced by AeroBalance must **never** be used as the sole basis for determining whether any real aircraft is safe, legal, or airworthy for flight.
- Every primary screen and every exported PDF report must display a clear educational-use notice.

### Standard Required Notice (UI & PDF Baseline)

> **Educational Simulator Notice:** AeroBalance is an educational weight-and-balance simulation tool only. It is not approved for operational flight planning, dispatch, or airworthiness determinations. Always consult the aircraft's current, FAA/authority-approved Pilot's Operating Handbook (POH), Airplane Flight Manual (AFM), and official Weight and Balance record prior to flight.

## 2. Zero-Fabrication Policy for Real Aircraft

Contributors and AI agents working on AeroBalance **must never invent, approximate from memory, or synthesize** operating parameters for real-world aircraft makes or models. Specifically, never fabricate:

- Basic Empty Weight (BEW), empty arm, or empty moment.
- Maximum Ramp, Takeoff, Landing, or Zero-Fuel weights.
- Loading station names, station arms, or compartment weight limits.
- Fuel tank capacities, unusable fuel quantities, or fuel arms.
- Center of Gravity (CG) envelope boundaries or utility/normal category envelopes.

Generic internet summaries or unverified third-party blogs are **not** acceptable substitutes for official aircraft documentation.

## 3. Fictional Demonstration Data Policy

To make AeroBalance immediately useful for learners without risking confusion with real aircraft specs:

- Bundled example profiles must represent **clearly fictional aircraft** (with unmistakable synthetic names/designators and `dataClassification: "demonstration"`).
- Demonstration profiles exist only to illustrate loading mechanics (e.g., positive/negative arms, fuel burn shift, forward/aft envelope limits, overweight alerts).
- Every screen, selector, chart, scenario comparison, and PDF report displaying a demonstration profile must render a visible **"FICTIONAL DEMO DATA — NOT FOR FLIGHT"** indicator (using both text/icon and visual styling, never color alone).

## 4. Source Traceability for Aircraft-Specific Data

Whenever a user (or future verified dataset) enters operating limits or station geometry for an actual aircraft, the profile must carry a `SourceReference` object with:

| Field | Purpose |
|---|---|
| `documentTitle` | Exact POH, AFM, TCDS, or W&B Equipment List title |
| `issuingAuthority` | Manufacturer, STC holder, or aviation authority |
| `revisionOrDate` | Revision number and effective date |
| `pageOrSection` | Specific section/page reference (e.g., Section 6 W&B) |
| `aircraftModelVariant` | Exact model, serial-number range, or registration applicability |
| `applicabilityNotes` | Modifications, STCs, or equipment caveats; confirms user responsibility |

Even when complete source metadata is supplied, AeroBalance must state that it does not independently verify document accuracy or certify regulatory compliance.

## 5. CG Envelope & Missing-Data Evaluation Rules

- **Polygonal Envelopes**: Represent envelopes using ordered `(cg, weight)` coordinate pairs rather than assuming constant forward/aft CG limits across all weights.
- **No Extrapolation**: Do not extend boundary lines above the highest configured weight vertex or below the lowest configured weight vertex.
- **Consistent Boundary Treatment**: Define exact edge/vertex inclusivity explicitly and apply a small floating-point tolerance (`epsilon`) deterministically.
- **Four Separate Evaluation Dimensions**:
  1. **Calculation Completed**: `Moment`, `Total Weight`, `Total Moment`, and `CG` computed safely.
  2. **Weight Limits Evaluated**: Checked against configured max weights (and station limits if configured).
  3. **CG Envelope Evaluated**: Checked against configured envelope polygon(s).
  4. **Unavailable / Unverified Data**: Required limits or envelope polygon are missing or malformed.
- **Zero False Positives**: If required weight limits or CG envelope geometry are missing, the system must display **"Cannot Evaluate — Required Operating Data Unavailable"** and never display "Within Limits" or "Compliant."
