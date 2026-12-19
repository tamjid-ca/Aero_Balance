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

test("mobile viewport workflow: drawer navigation, touch targets, and zero horizontal overflow", async ({
  page,
}) => {
  const runtimeErrors = attachRuntimeErrorListeners(page);

  await page.goto("/");
  await assertNoHorizontalOverflow(page);

  const navButton = page.getByRole("button", {
    name: /Open navigation menu/i,
  });
  const navBox = await navButton.boundingBox();
  expect(navBox?.height ?? 0).toBeGreaterThanOrEqual(44);
  await navButton.click();

  await page.getByRole("link", { name: /Calculator/i }).click();
  await expect(page).toHaveURL(/\/calculator/);
  await assertNoHorizontalOverflow(page);

  const loadDemoBtn = page.getByRole("button", {
    name: /Load Demo Example/i,
  });
  const btnBox = await loadDemoBtn.boundingBox();
  expect(btnBox?.height ?? 0).toBeGreaterThanOrEqual(44);
  await loadDemoBtn.click();
  await expect(page.getByTestId("calc-total-weight")).toHaveText("2,300.0 lb");

  for (const route of [
    "/simulator",
    "/envelope",
    "/scenarios",
    "/reports",
    "/settings",
  ]) {
    await page.goto(route);
    await assertNoHorizontalOverflow(page);
  }

  expect(runtimeErrors).toEqual([]);
});
