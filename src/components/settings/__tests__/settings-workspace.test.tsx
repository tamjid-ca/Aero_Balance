// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { CalculatorWorkspace } from "@/components/calculator/calculator-workspace";
import { AircraftProfileProvider } from "@/components/providers/aircraft-profile-provider";
import { LoadingStateProvider } from "@/components/providers/loading-state-provider";
import { ScenarioProvider } from "@/components/providers/scenario-provider";
import { SettingsProvider } from "@/components/providers/settings-provider";
import { SettingsWorkspace } from "@/components/settings/settings-workspace";
import { STORAGE_KEYS } from "@/persistence";

afterEach(() => {
  cleanup();
  window.localStorage.clear();
});

function renderFullProviders(includeCalculator = false) {
  return render(
    <AircraftProfileProvider>
      <LoadingStateProvider>
        <ScenarioProvider>
          <SettingsProvider>
            <SettingsWorkspace />
            {includeCalculator ? <CalculatorWorkspace /> : null}
          </SettingsProvider>
        </ScenarioProvider>
      </LoadingStateProvider>
    </AircraftProfileProvider>
  );
}

describe("SettingsWorkspace & persistence integration", () => {
  it("persists workbench loads across provider unmount and remount without altering calculations", async () => {
    const user = userEvent.setup();
    const firstRender = renderFullProviders(true);

    // Trigger a live load modification in CalculatorWorkspace (1,500 lb -> 2,300 lb, CG 42.59 in).
    await user.click(screen.getByRole("button", { name: /Load Demo Example/i }));
    expect(screen.getByTestId("calc-total-weight")).toHaveTextContent("2,300.0 lb");
    expect(screen.getByTestId("calc-cg")).toHaveTextContent("42.59 in");

    // Verify localStorage has saved workbench data before reload.
    await waitFor(() => {
      expect(window.localStorage.getItem(STORAGE_KEYS.workbench)).not.toBeNull();
    });

    // Simulate full browser reload by unmounting and remounting clean providers.
    firstRender.unmount();
    renderFullProviders(true);

    await waitFor(() => {
      expect(screen.getByTestId("calc-total-weight")).toHaveTextContent("2,300.0 lb");
    });
    expect(screen.getByTestId("calc-cg")).toHaveTextContent("42.59 in");
  });

  it("recovers safely and shows an alert when localStorage contains corrupted JSON", async () => {
    window.localStorage.setItem(STORAGE_KEYS.profiles, "{corrupted-json");
    renderFullProviders(false);

    await waitFor(() => {
      expect(
        screen.getByText(/Saved aircraft profiles contain malformed JSON/i)
      ).toBeInTheDocument();
    });

    // Bundled fictional demo profile remains safely available despite corrupted storage.
    expect(screen.getByTestId("settings-profile-count")).toHaveTextContent("1");
  });

  it("exports JSON backup, clears local storage with confirmation, rejects invalid JSON, and restores valid backup", async () => {
    const user = userEvent.setup();
    renderFullProviders(true);

    await user.click(screen.getByRole("button", { name: /Load Demo Example/i }));
    await waitFor(() => {
      expect(screen.getByTestId("calc-total-weight")).toHaveTextContent("2,300.0 lb");
    });

    // Export JSON into textarea (stub anchor click & objectURL cleanly in jsdom).
    const anchorClickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, "click")
      .mockImplementation(() => {});
    const objectUrlSpy = vi
      .spyOn(URL, "createObjectURL")
      .mockReturnValue("blob:aerobalance-test");
    const revokeSpy = vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});

    await user.click(screen.getByRole("button", { name: /Export JSON Backup/i }));
    anchorClickSpy.mockRestore();
    objectUrlSpy.mockRestore();
    revokeSpy.mockRestore();
    const backupTextarea = screen.getByLabelText(
      /Backup JSON Payload/i
    ) as HTMLTextAreaElement;
    const savedJson = backupTextarea.value;
    expect(savedJson).toContain('"application": "AeroBalance"');

    // Two-step storage clear resets workbench back to 1,500.0 lb and clears keys.
    await user.click(screen.getByRole("button", { name: /Clear All Local Data/i }));
    await user.click(screen.getByRole("button", { name: /Confirm Clear Storage/i }));

    await waitFor(() => {
      expect(screen.getByTestId("calc-total-weight")).toHaveTextContent("1,500.0 lb");
      expect(screen.getByTestId("settings-total-bytes")).toHaveTextContent("0 B");
    });

    // Reject malformed pasted JSON cleanly without overwriting active state.
    fireEvent.change(backupTextarea, { target: { value: "{bad json" } });
    await user.click(screen.getByRole("button", { name: /Validate & Restore JSON/i }));
    expect(screen.getByText(/Imported backup is not valid JSON/i)).toBeInTheDocument();
    expect(screen.getByTestId("calc-total-weight")).toHaveTextContent("1,500.0 lb");

    // Restore valid exported backup JSON and verify 2,300.0 lb loads come right back.
    fireEvent.change(backupTextarea, { target: { value: savedJson } });
    await user.click(screen.getByRole("button", { name: /Validate & Restore JSON/i }));
    await waitFor(() => {
      expect(screen.getByTestId("calc-total-weight")).toHaveTextContent("2,300.0 lb");
    });
  });
});
