// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AircraftProfileProvider } from "@/components/providers/aircraft-profile-provider";
import { LoadingStateProvider } from "@/components/providers/loading-state-provider";
import { SimulatorWorkspace } from "@/components/simulator/simulator-workspace";

// Recharts ResponsiveContainer inside synchronized CG Envelope card expects ResizeObserver & box dimensions.
class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}

function createDataTransferMock() {
  const store = new Map<string, string>();
  return {
    dropEffect: "move",
    effectAllowed: "move",
    setData: (type: string, value: string) => {
      store.set(type, value);
    },
    getData: (type: string) => store.get(type) ?? "",
    clearData: () => {
      store.clear();
    },
  };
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

function renderSimulator() {
  return render(
    <AircraftProfileProvider>
      <LoadingStateProvider>
        <SimulatorWorkspace />
      </LoadingStateProvider>
    </AircraftProfileProvider>
  );
}

describe("SimulatorWorkspace integration", () => {
  it("renders 2D SVG aircraft stations, CG marker, fictional notice, and initial empty baseline", () => {
    renderSimulator();

    expect(
      screen.getAllByText(/FICTIONAL DEMO DATA — NOT FOR FLIGHT/i).length
    ).toBeGreaterThanOrEqual(1);

    expect(
      screen.getByRole("region", {
        name: /2D interactive aircraft loading diagram for AeroTrainer AT-400/i,
      })
    ).toBeInTheDocument();

    expect(screen.getByTestId("sim-station-nose-bay")).toBeInTheDocument();
    expect(screen.getByTestId("sim-station-front-seats")).toBeInTheDocument();
    expect(screen.getByTestId("sim-station-rear-seats")).toBeInTheDocument();
    expect(screen.getByTestId("sim-station-wing-fuel")).toBeInTheDocument();
    expect(screen.getByTestId("sim-station-aft-baggage")).toBeInTheDocument();
    expect(screen.getByTestId("sim-cg-marker")).toBeInTheDocument();

    expect(screen.getByTestId("sim-total-weight")).toHaveTextContent("1,500.0 lb");
    expect(screen.getByTestId("sim-total-moment")).toHaveTextContent("60,000 lb-in");
    expect(screen.getByTestId("sim-cg")).toHaveTextContent("40.00 in");
  });

  it("loads fictional demo example, updates station inspector on selection, and shifts CG via drag-and-drop reassignment", async () => {
    const user = userEvent.setup();
    renderSimulator();

    await user.click(screen.getByRole("button", { name: /Load Demo Example/i }));

    expect(screen.getByTestId("sim-total-weight")).toHaveTextContent("2,300.0 lb");
    expect(screen.getByTestId("sim-cg")).toHaveTextContent("42.59 in");

    // Click aft baggage station on the 2D SVG diagram and verify StationInspectorPanel updates.
    fireEvent.click(screen.getByTestId("sim-station-aft-baggage"));
    expect(screen.getByTestId("inspector-station-weight")).toHaveTextContent("40.0 lb");

    // Drag Aft Baggage item chip onto Nose Compartment (-15 in) and confirm CG moves forward.
    const aftBagChip = screen
      .getAllByRole("button", { name: /Aft Baggage/i })
      .find((el) => el.getAttribute("draggable") === "true");
    expect(aftBagChip).toBeDefined();
    if (!aftBagChip) return;

    const noseStation = screen.getByTestId("sim-station-nose-bay");
    const dataTransfer = createDataTransferMock();

    fireEvent.dragStart(aftBagChip, { dataTransfer });
    fireEvent.dragOver(noseStation, { dataTransfer });
    fireEvent.drop(noseStation, { dataTransfer });

    // Weight stays 2,300.0 lb, total moment drops from 97,950 to 93,510 lb-in, CG moves from 42.59 to 40.66 in.
    expect(screen.getByTestId("sim-total-weight")).toHaveTextContent("2,300.0 lb");
    expect(screen.getByTestId("sim-total-moment")).toHaveTextContent("93,510 lb-in");
    expect(screen.getByTestId("sim-cg")).toHaveTextContent("40.66 in");
  });

  it("adds a dropped new payload token to the target station and resets cleanly with Zero Loads", async () => {
    const user = userEvent.setup();
    renderSimulator();

    const cargoToken = screen
      .getByText(/\+ Cargo \(50 lb\)/i)
      .closest('[draggable="true"]');
    expect(cargoToken).not.toBeNull();
    if (!cargoToken) return;

    const rearSeats = screen.getByTestId("sim-station-rear-seats");
    const dataTransfer = createDataTransferMock();

    fireEvent.dragStart(cargoToken, { dataTransfer });
    fireEvent.dragOver(rearSeats, { dataTransfer });
    fireEvent.drop(rearSeats, { dataTransfer });

    // Empty 1,500 lb + 50 lb at rear-seats (72 in) => 1,550.0 lb, moment 63,600 lb-in, CG 41.03 in.
    expect(screen.getByTestId("sim-total-weight")).toHaveTextContent("1,550.0 lb");
    expect(screen.getByTestId("sim-total-moment")).toHaveTextContent("63,600 lb-in");
    expect(screen.getByTestId("sim-cg")).toHaveTextContent("41.03 in");
    expect(screen.getByTestId("inspector-station-weight")).toHaveTextContent("50.0 lb");

    // Verify Zero Loads resets everything cleanly back to empty baseline.
    await user.click(screen.getByRole("button", { name: /Zero Loads/i }));
    expect(screen.getByTestId("sim-total-weight")).toHaveTextContent("1,500.0 lb");
    expect(screen.getByTestId("sim-cg")).toHaveTextContent("40.00 in");
  });
});
