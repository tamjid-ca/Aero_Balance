// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { CalculatorWorkspace } from "@/components/calculator/calculator-workspace";
import { AircraftProfileProvider } from "@/components/providers/aircraft-profile-provider";
import { LoadingStateProvider } from "@/components/providers/loading-state-provider";

function renderCalculator() {
  return render(
    <AircraftProfileProvider>
      <LoadingStateProvider>
        <CalculatorWorkspace />
      </LoadingStateProvider>
    </AircraftProfileProvider>
  );
}

afterEach(() => {
  cleanup();
  window.localStorage.clear();
});

describe("CalculatorWorkspace integration", () => {
  it("renders demo baseline totals from the calculation engine and updates live on Load Demo Example and Zero Loads", async () => {
    const user = userEvent.setup();
    renderCalculator();

    expect(
      screen.getAllByText(/FICTIONAL DEMO DATA — NOT FOR FLIGHT/i).length
    ).toBeGreaterThanOrEqual(1);

    expect(screen.getByTestId("calc-total-weight")).toHaveTextContent("1,500.0 lb");
    expect(screen.getByTestId("calc-total-moment")).toHaveTextContent("60,000 lb-in");
    expect(screen.getByTestId("calc-cg")).toHaveTextContent("40.00 in");

    await user.click(screen.getByRole("button", { name: /load demo example/i }));

    // 1500 + (30 + 340 + 150 + 240 + 40) = 2300.0 lb
    // 60000 + (-450 + 12240 + 10800 + 11520 + 3840) = 97950 lb-in
    // 97950 / 2300 = 42.586956... -> 42.59 in
    expect(screen.getByTestId("calc-total-weight")).toHaveTextContent("2,300.0 lb");
    expect(screen.getByTestId("calc-total-moment")).toHaveTextContent("97,950 lb-in");
    expect(screen.getByTestId("calc-cg")).toHaveTextContent("42.59 in");
    expect(screen.getByTestId("calc-zfw")).toHaveTextContent("2,060.0 lb");

    await user.click(screen.getByRole("button", { name: /zero loads/i }));

    expect(screen.getByTestId("calc-total-weight")).toHaveTextContent("1,500.0 lb");
    expect(screen.getByTestId("calc-total-moment")).toHaveTextContent("60,000 lb-in");
    expect(screen.getByTestId("calc-cg")).toHaveTextContent("40.00 in");
  });

  it("handles negative, invalid, and cleared weights safely without NaN or Infinity leaks", async () => {
    const user = userEvent.setup();
    renderCalculator();

    const row = screen.getByTestId("loading-item-row-1");
    const weightInput = row.querySelector('input[inputmode="decimal"]');
    expect(weightInput).not.toBeNull();

    if (weightInput) {
      await user.clear(weightInput);
      await user.type(weightInput, "-50");
    }

    const alerts = screen.getAllByRole("alert");
    expect(alerts.length).toBeGreaterThanOrEqual(1);
    expect(
      alerts.some((el) =>
        /must be a finite number greater than or equal to zero/i.test(
          el.textContent ?? ""
        )
      )
    ).toBe(true);
    expect(screen.getByTestId("calc-total-weight")).toHaveTextContent("— lb");
    expect(screen.getByTestId("calc-cg")).toHaveTextContent("— in");
    expect(document.body.textContent).not.toMatch(/NaN|Infinity/);

    if (weightInput) {
      await user.clear(weightInput);
      await user.type(weightInput, "200");
    }

    // 1500 + 200 = 1700 lb; 60000 + 200*36 = 67200 lb-in; 67200/1700 = 39.5294... -> 39.53 in
    expect(screen.getByTestId("calc-total-weight")).toHaveTextContent("1,700.0 lb");
    expect(screen.getByTestId("calc-total-moment")).toHaveTextContent("67,200 lb-in");
    expect(screen.getByTestId("calc-cg")).toHaveTextContent("39.53 in");
  });

  it("supports empty baseline simulation override, item toggling, adding, and removal", async () => {
    const user = userEvent.setup();
    renderCalculator();

    const emptyWeightInput = screen.getByLabelText(/basic empty weight/i);
    await user.clear(emptyWeightInput);
    await user.type(emptyWeightInput, "1600");

    // 1600 * 40 = 64000 lb-in
    expect(screen.getByTestId("calc-empty-derived")).toHaveTextContent("64,000 lb-in");
    expect(screen.getByTestId("calc-total-weight")).toHaveTextContent("1,600.0 lb");

    // Add a passenger item and enter 180 lb
    await user.click(screen.getByRole("button", { name: /add passenger/i }));
    const newRow = screen.getByTestId("loading-item-row-5");
    const newWeightInput = newRow.querySelector('input[inputmode="decimal"]');
    expect(newWeightInput).not.toBeNull();
    if (newWeightInput) {
      await user.clear(newWeightInput);
      await user.type(newWeightInput, "180");
    }

    // Passenger defaults to front-seats (arm 36): 1600 + 180 = 1780 lb
    expect(screen.getByTestId("calc-total-weight")).toHaveTextContent("1,780.0 lb");

    // Toggle item off -> excluded from calculation
    const checkbox = newRow.querySelector('[role="checkbox"]');
    expect(checkbox).not.toBeNull();
    if (checkbox) {
      await user.click(checkbox);
    }
    expect(screen.getByTestId("item-moment-5")).toHaveTextContent("Excluded");
    expect(screen.getByTestId("calc-total-weight")).toHaveTextContent("1,600.0 lb");

    // Reset baseline back to profile default (1500 lb)
    await user.click(screen.getByRole("button", { name: /reset baseline/i }));
    expect(screen.getByTestId("calc-total-weight")).toHaveTextContent("1,500.0 lb");
  });
});
