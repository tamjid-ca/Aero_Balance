// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AircraftProfileProvider } from "@/components/providers/aircraft-profile-provider";
import { LoadingStateProvider } from "@/components/providers/loading-state-provider";
import { ScenarioProvider } from "@/components/providers/scenario-provider";
import { SettingsProvider } from "@/components/providers/settings-provider";
import { ReportWorkspace } from "@/components/reports/report-workspace";

class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}

beforeAll(() => {
  globalThis.ResizeObserver = ResizeObserverStub;
  Element.prototype.scrollIntoView = () => {};
  HTMLElement.prototype.hasPointerCapture = () => false;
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
  vi.restoreAllMocks();
});

function renderReports() {
  return render(
    <AircraftProfileProvider>
      <LoadingStateProvider>
        <ScenarioProvider>
          <SettingsProvider>
            <ReportWorkspace />
          </SettingsProvider>
        </ScenarioProvider>
      </LoadingStateProvider>
    </AircraftProfileProvider>
  );
}

describe("ReportWorkspace integration", () => {
  it("renders printable report preview aligned with workbench totals and mandatory fictional notices", () => {
    renderReports();

    expect(screen.getByTestId("report-preview-sheet")).toBeInTheDocument();
    expect(screen.getAllByText(/FICTIONAL DEMO DATA/i).length).toBeGreaterThanOrEqual(
      1
    );
    expect(screen.getByTestId("report-total-weight")).toHaveTextContent("1,500.0 lb");
    expect(screen.getByTestId("report-total-moment")).toHaveTextContent("60,000 lb-in");
    expect(screen.getByTestId("report-cg")).toHaveTextContent("40.00 in");
  });

  it("switches source to a saved scenario, updates totals/validation, and runs real PDF generation on Download", async () => {
    const user = userEvent.setup();
    const clickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, "click")
      .mockImplementation(() => {});
    const objectUrlSpy = vi
      .spyOn(URL, "createObjectURL")
      .mockReturnValue("blob:aerobalance-pdf-test");
    const revokeSpy = vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});

    renderReports();

    // Open Loading Source Radix Select and pick Aft-Loaded CG Study.
    await user.click(screen.getByRole("combobox", { name: /Loading Source/i }));
    await user.click(
      await screen.findByRole("option", {
        name: /Aft-Loaded CG Study \(Fictional Demo\)/i,
      })
    );

    await waitFor(() => {
      expect(screen.getByTestId("report-total-weight")).toHaveTextContent("2,300.0 lb");
      expect(screen.getByTestId("report-cg")).toHaveTextContent("48.31 in");
    });

    expect(screen.getByText(/Within Configured Limits/i)).toBeInTheDocument();
    expect(
      screen.getAllByText(/Outside Configured Envelope/i).length
    ).toBeGreaterThanOrEqual(1);

    await user.click(screen.getByTestId("download-pdf-btn"));

    expect(objectUrlSpy).toHaveBeenCalledTimes(1);
    const createdBlob = objectUrlSpy.mock.calls[0]?.[0] as Blob;
    expect(createdBlob.type).toBe("application/pdf");
    expect(createdBlob.size).toBeGreaterThan(1000);
    expect(clickSpy).toHaveBeenCalledTimes(1);
    expect(revokeSpy).toHaveBeenCalledWith("blob:aerobalance-pdf-test");

    expect(screen.getByRole("status")).toHaveTextContent(
      /aerobalance-aft-loaded-cg-study-fictional-demo-.*\.pdf/i
    );
  });
});
