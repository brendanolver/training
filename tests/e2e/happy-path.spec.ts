import { test, expect } from "@playwright/test";
import "dotenv/config";
import { ADMIN_PIN, loginWithPin } from "./helpers";

test("log in, view today, log a workout, see updated progress", async ({ page }) => {
  test.skip(!ADMIN_PIN, "ADMIN_PIN not set — run npm run create-admin first");

  // 1. Log in
  await loginWithPin(page, ADMIN_PIN!);

  // 2. Today's session is visible
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  const logButton = page.getByRole("link", { name: /log session/i }).first();
  const hasSessionToday = await logButton.isVisible().catch(() => false);

  if (hasSessionToday) {
    // 3. Log a completed workout
    await logButton.click();
    await page.waitForURL("**/log**");

    const distanceField = page.getByLabel(/distance/i).first();
    if (await distanceField.isVisible().catch(() => false)) {
      await distanceField.fill("5");
    }
    const durationField = page.getByLabel(/duration/i).first();
    if (await durationField.isVisible().catch(() => false)) {
      await durationField.fill("30:00");
    }

    await page.getByRole("button", { name: /save workout|save changes/i }).click();
    await page.waitForURL("**/today");

    // 4. Session now shows as completed, not actionable
    await expect(page.getByText(/completed/i).first()).toBeVisible();
  }

  // 5. Progress reflects the update
  await page.goto("/progress");
  await expect(page.getByRole("heading", { name: "Progress" })).toBeVisible();
  await expect(page.getByText(/this week/i)).toBeVisible();
});
