import { expect, test, type Page } from "@playwright/test";

function attachRuntimeErrorListeners(page: Page): string[] {
  const errors: string[] = [];
  page.on("pageerror", (err) => {
    errors.push(`pageerror: ${err.message}`);
  });
  page.on("console", (msg) => {
    if (msg.type() === "error") {
      errors.push(`console.error: ${msg.text()}`);
    }
  });
  return errors;
}

async function assertNoHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth
  );
  expect(overflow).toBeLessThanOrEqual(2);
}

test("desktop workflow: calculate, sync 2D simulator, persist across reload, compare scenarios, export PDF, and clear storage", async ({
  page,
}) => {
  const runtimeErrors = attachRuntimeErrorListeners(page);

  // 1. Dashboard & Skip Link keyboard navigation
  await page.goto("/");
  await expect(
    page.getByText(/Educational Simulator Only — Not for Flight Release/i)
  ).toBeVisible();
  await expect(
    page.getByText(/AeroTrainer AT-400 \(Fictional Demo\)/i).first()
  ).toBeVisible();

  await page.keyboard.press("Tab");
  const skipLink = page.getByRole("link", { name: /Skip to main content/i });
  await expect(skipLink).toBeFocused();
  await page.keyboard.press("Enter");

  await assertNoHorizontalOverflow(page);

  // 2. Calculator: Load fictional demo example
  await page
    .getByRole("link", { name: /Calculator/i })
    .first()
    .click();
  await expect(page).toHaveURL(/\/calculator/);
  await page.getByRole("button", { name: /Load Demo Example/i }).click();
  await expect(page.getByTestId("calc-total-weight")).toHaveText("2,300.0 lb");
  await expect(page.getByTestId("calc-cg")).toHaveText("42.59 in");

  // 3. Real browser reload persistence check + Metric global toggle + Tooltip check
  await page.waitForTimeout(250);
  await page.reload();
  await expect(page.getByTestId("calc-total-weight")).toHaveText("2,300.0 lb");
  await expect(page.getByTestId("calc-cg")).toHaveText("42.59 in");

  // Beginner tooltip inspection
  await page.getByTestId("tooltip-cg").first().click();
  await expect(page.getByText(/Why it matters:/i).first()).toBeVisible();

  // Switch Global Units to Metric via topbar DropdownMenu
  await page.getByTestId("topbar-units-menu-trigger").click();
  await expect(page.getByRole("menu")).toBeVisible();
  await page
    .getByRole("menuitemradio", { name: /Metric \(kg · mm · kg-mm\)/i })
    .click();
  await expect(page.getByRole("menu")).toBeHidden();
  await expect(page.getByTestId("calc-total-weight")).toHaveText("1,043.3 kg");
  await expect(page.getByTestId("calc-cg")).toHaveText("1,081.71 mm");

  // Switch back to Imperial and confirm exact restoration without rounding drift
  await page.getByTestId("topbar-units-menu-trigger").click();
  await expect(page.getByRole("menu")).toBeVisible();
  await page
    .getByRole("menuitemradio", { name: /Imperial \(lb · in · lb-in\)/i })
    .click();
  await expect(page.getByRole("menu")).toBeHidden();
  await expect(page.getByTestId("calc-total-weight")).toHaveText("2,300.0 lb");
  await expect(page.getByTestId("calc-cg")).toHaveText("42.59 in");

  // 4. 2D Simulator synchronization & station inspection
  await page
    .getByRole("link", { name: /Simulator/i })
    .first()
    .click();
  await expect(page).toHaveURL(/\/simulator/);
  await expect(page.getByTestId("sim-total-weight")).toHaveText("2,300.0 lb");
  await expect(page.getByTestId("sim-cg")).toHaveText("42.59 in");
  await page.getByTestId("sim-station-aft-baggage").click();
  await expect(page.getByTestId("inspector-station-weight")).toHaveText("40.0 lb");

  // 5. CG Envelope view
  await page
    .getByRole("link", { name: /Envelope/i })
    .first()
    .click();
  await expect(page).toHaveURL(/\/envelope/);
  await expect(page.getByText(/Inside Envelope/i).first()).toBeVisible();

  // 6. Scenarios isolated duplication & comparison
  await page
    .getByRole("link", { name: /Scenarios/i })
    .first()
    .click();
  await expect(page).toHaveURL(/\/scenarios/);
  await expect(page.getByTestId("scenario-comparison-card")).toBeVisible();
  await page
    .getByRole("button", {
      name: /Duplicate Dual Training — Balanced \(Fictional Demo\)/i,
    })
    .click();
  await expect(page.getByTestId("editor-scenario-weight")).toHaveText("2,130.0 lb");

  // 7. Educational PDF Report generation, DatePicker study date & download
  await page
    .getByRole("link", { name: /Reports/i })
    .first()
    .click();
  await expect(page).toHaveURL(/\/reports/);
  await page
    .getByRole("button", { name: /Pick study date for report header/i })
    .click();
  await page
    .locator('[data-slot="calendar"] button:not([disabled])')
    .filter({ hasText: /^15$/ })
    .first()
    .click();
  await expect(page.getByText(/Study Date: \d{4}-\d{2}-15/i)).toBeVisible();
  const downloadPromise = page.waitForEvent("download");
  await page.getByTestId("download-pdf-btn").click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(/^aerobalance-.*\.pdf$/);

  // 8. Settings clean local storage reset
  await page
    .getByRole("link", { name: /Settings/i })
    .first()
    .click();
  await expect(page).toHaveURL(/\/settings/);
  await page.getByRole("button", { name: /Clear All Local Data/i }).click();
  await page.getByRole("button", { name: /Confirm Clear Storage/i }).click();
  await expect(page.getByTestId("settings-total-bytes")).toHaveText("0 B");

  // 9. Aircraft Profiles & Help Guide smoke checks
  await page
    .getByRole("link", { name: /Aircraft/i })
    .first()
    .click();
  await expect(page).toHaveURL(/\/aircraft/);
  await page.getByRole("link", { name: /Guide/i }).first().click();
  await expect(page).toHaveURL(/\/guide/);
  await expect(page.getByText(/Moment = Weight × Arm/i)).toBeVisible();

  expect(runtimeErrors).toEqual([]);
});
