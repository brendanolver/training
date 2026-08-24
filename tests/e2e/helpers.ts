import type { Page } from "@playwright/test";

export const ADMIN_PIN = process.env.ADMIN_PIN;

export async function loginWithPin(page: Page, pin: string) {
  await page.goto("/login");
  for (let i = 0; i < pin.length; i++) {
    await page.getByLabel(`PIN digit ${i + 1}`).fill(pin[i]);
  }
  await page.waitForURL("**/today");
}
