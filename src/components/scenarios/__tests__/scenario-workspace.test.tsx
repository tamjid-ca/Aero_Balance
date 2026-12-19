// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { CalculatorWorkspace } from "@/components/calculator/calculator-workspace";
import { AircraftProfileProvider } from "@/components/providers/aircraft-profile-provider";
import { LoadingStateProvider } from "@/components/providers/loading-state-provider";
import { ScenarioProvider } from "@/components/providers/scenario-provider";
import { ScenarioWorkspace } from "@/components/scenarios/scenario-workspace";

afterEach(() => {
  cleanup();
  window.localStorage.clear();
});

function renderScenarios(includeCalculator = false) {
  return render(
    <AircraftProfileProvider>
      <LoadingStateProvider>
        <ScenarioProvider>
          <ScenarioWorkspace />
          {includeCalculator ? <CalculatorWorkspace /> : null}
        </ScenarioProvider>
      </LoadingStateProvider>
    </AircraftProfileProvider>
  );
}

describe("ScenarioWorkspace integration", () => {
  it("renders demo scenario presets, side-by-side deltas, and separate envelope status differences", () => {
    renderScenarios();

    expect(
      screen.getAllByText(/FICTIONAL DEMO DATA — NOT FOR FLIGHT/i).length
    ).toBeGreaterThanOrEqual(1);

    const balancedCard = screen.getByTestId("scenario-card-demo-scenario-balanced");
    const forwardCard = screen.getByTestId("scenario-card-demo-scenario-forward");
    const aftCard = screen.getByTestId("scenario-card-demo-scenario-aft-cg");

    expect(within(balancedCard).getByText(/2,130\.0 lb/i)).toBeInTheDocument();
    expect(within(forwardCard).getByText(/2,065\.0 lb/i)).toBeInTheDocument();
    expect(within(aftCard).getByText(/2,300\.0 lb/i)).toBeInTheDocument();

    const comparisonCard = screen.getByTestId("scenario-comparison-card");
    expect(within(comparisonCard).getByText(/\+170\.0 lb/i)).toBeInTheDocument();
    expect(within(comparisonCard).getByText(/\+24,780 lb-in/i)).toBeInTheDocument();
    expect(within(comparisonCard).getByText(/\+7\.78 in \(Aft\)/i)).toBeInTheDocument();
    expect(within(comparisonCard).getByText(/Status Differs/i)).toBeInTheDocument();
  });

  it("duplicates and edits a scenario independently without modifying the source scenario", async () => {
    const user = userEvent.setup();
    renderScenarios();

    await user.click(
      screen.getByRole("button", {
        name: /Duplicate Dual Training — Balanced \(Fictional Demo\)/i,
      })
    );

    const editor = screen.getByTestId("scenario-editor-card");
    expect(screen.getByTestId("editor-scenario-weight")).toHaveTextContent(
      "2,130.0 lb"
    );

    // Edit row 0 (nose-bay arm -15 in: change 20 lb -> 70 lb => +50 lb, -750 lb-in).
    const row0 = within(editor).getByTestId("scenario-item-row-0");
    const weightInput = row0.querySelector('input[inputmode="decimal"]');
    expect(weightInput).not.toBeNull();
    if (weightInput) {
      await user.clear(weightInput);
      await user.type(weightInput, "70");
    }

    expect(screen.getByTestId("editor-scenario-weight")).toHaveTextContent(
      "2,180.0 lb"
    );

    // Original balanced demo preset remains strictly unchanged at 2,130.0 lb.
    const originalCard = screen.getByTestId("scenario-card-demo-scenario-balanced");
    expect(within(originalCard).getByText(/2,130\.0 lb/i)).toBeInTheDocument();
  });

  it("captures active workbench state into a new scenario and restores any scenario into CalculatorWorkspace", async () => {
    const user = userEvent.setup();
    renderScenarios(true);

    // Initially calculator is at empty baseline (1,500.0 lb). Apply Aft-Loaded CG Study (2,300.0 lb).
    await user.click(
      screen.getByRole("button", {
        name: /Apply Aft-Loaded CG Study \(Fictional Demo\) to workbench/i,
      })
    );

    expect(screen.getByTestId("calc-total-weight")).toHaveTextContent("2,300.0 lb");
    expect(screen.getByTestId("calc-cg")).toHaveTextContent("48.31 in");

    // Capture current active workbench (2,300 lb) as a new scenario.
    await user.click(screen.getByRole("button", { name: /Capture Active Workbench/i }));
    expect(screen.getByDisplayValue(/Workbench Snapshot #4/i)).toBeInTheDocument();
    expect(screen.getByTestId("editor-scenario-weight")).toHaveTextContent(
      "2,300.0 lb"
    );
  });
});
