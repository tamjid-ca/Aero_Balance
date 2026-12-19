// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { CalculatorWorkspace } from "@/components/calculator/calculator-workspace";
import { EnvelopeWorkspace } from "@/components/envelope/envelope-workspace";
import { AircraftProfileProvider } from "@/components/providers/aircraft-profile-provider";
import { LoadingStateProvider } from "@/components/providers/loading-state-provider";

// Recharts ResponsiveContainer relies on ResizeObserver and element dimensions in browser environments.
class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}

beforeAll(() => {
  globalThis.ResizeObserver = ResizeObserverStub;
  Object.defineProperty(HTMLElement.prototype, "clientWidth", {
    configurable: true,
    value: 640,
  });
  Object.defineProperty(HTMLElement.prototype, "clientHeight", {
    configurable: true,
    value: 320,
  });
  Object.defineProperty(HTMLElement.prototype, "getBoundingClientRect", {
    configurable: true,
    value: () => ({
      width: 640,
      height: 320,
      top: 0,
      left: 0,
      bottom: 320,
      right: 640,
      x: 0,
      y: 0,
      toJSON: () => {},
    }),
  });
});

afterEach(() => {
  cleanup();
  window.localStorage.clear();
});

describe("EnvelopeWorkspace integration", () => {
  it("renders demo envelope plot, four-state diagnostics, and weight checks from active configuration", () => {
    render(
      <AircraftProfileProvider>
        <LoadingStateProvider>
          <EnvelopeWorkspace />
        </LoadingStateProvider>
      </AircraftProfileProvider>
    );

    expect(
      screen.getAllByText(/FICTIONAL DEMO DATA — NOT FOR FLIGHT/i).length
    ).toBeGreaterThanOrEqual(1);
    expect(screen.getByRole("img", { name: /CG envelope plot/i })).toBeInTheDocument();
    expect(screen.getAllByText(/Inside Envelope/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText(/Within Limits/i)).toBeInTheDocument();
    expect(screen.getByText(/Max Takeoff Weight/i)).toBeInTheDocument();
    expect(screen.getByText(/35\.00 in to 48\.00 in/i)).toBeInTheDocument();
  });

  it("updates envelope status to Outside Envelope and Exceeds Limits when loading pushes CG aft and over station/MTOW limits", async () => {
    const user = userEvent.setup();

    render(
      <AircraftProfileProvider>
        <LoadingStateProvider>
          <CalculatorWorkspace />
          <EnvelopeWorkspace />
        </LoadingStateProvider>
      </AircraftProfileProvider>
    );

    // Put 1200 lb in aft-baggage (arm 96 -> pushes weight to 2700 lb and CG aft to ~64.89 in)
    const aftBagRow = screen.getByTestId("loading-item-row-4");
    const weightInput = aftBagRow.querySelector('input[inputmode="decimal"]');
    expect(weightInput).not.toBeNull();

    if (weightInput) {
      await user.clear(weightInput);
      await user.type(weightInput, "1200");
    }

    expect(screen.getAllByText(/Outside Envelope/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText(/Exceeds Limits/i).length).toBeGreaterThanOrEqual(1);
    expect(
      screen.getAllByText(
        /exceeds "Normal Training Envelope \(Fictional Demo\)" upper weight boundary/i
      ).length
    ).toBeGreaterThanOrEqual(1);
  });
});
