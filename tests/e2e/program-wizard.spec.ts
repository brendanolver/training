import { test, expect } from "@playwright/test";
import "dotenv/config";

const EMAIL = process.env.ADMIN_EMAIL!;
const PASSWORD = process.env.ADMIN_PASSWORD!;

test.beforeEach(async ({ page }) => {
  test.skip(!EMAIL || !PASSWORD, "ADMIN_EMAIL / ADMIN_PASSWORD not set — run npm run create-admin first");
  await page.goto("/login");
  await page.getByLabel("Email").fill(EMAIL);
  await page.getByLabel("Password").fill(PASSWORD);
  await page.getByRole("button", { name: /sign in/i }).click();
  await page.waitForURL("**/today");
});

test("creates a new blank program through the wizard", async ({ page }) => {
  await page.goto("/programs/new");
  await expect(page.getByRole("heading", { name: "New program" })).toBeVisible();

  // Step 1: program type — Strength
  await page.getByRole("button", { name: "Strength", exact: true }).click();
  await page.getByRole("button", { name: "Continue" }).click();

  // Step 2: goal or event
  const programName = `Blank Test Program ${Date.now()}`;
  await page.getByLabel("Program name").fill(programName);
  await page.getByLabel("Program start date").fill("2026-11-02");
  await page.getByLabel("Program end date").fill("2026-11-30");
  await page.getByRole("button", { name: "Continue" }).click();

  // Step 3: preferences — accept defaults
  await page.getByRole("button", { name: "Continue" }).click();

  // Step 4: starting point — blank is already selected by default
  await expect(page.getByText("Blank program", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Create program" }).click();

  await page.waitForURL("**/programs/**");
  await expect(page.getByRole("heading", { name: programName })).toBeVisible();
});

test("creates a new program from the Melbourne Half Marathon template", async ({ page }) => {
  await page.goto("/programs");
  // Templates are listed alphabetically ("Blank Custom Program" then "Melbourne
  // Half Marathon (8-Week)"), so its "Use" link is the last one on the page.
  await page.getByRole("link", { name: "Use" }).last().click();

  await page.waitForURL("**/programs/new**");

  await page.getByRole("button", { name: "Running", exact: true }).click();
  await page.getByRole("button", { name: "Continue" }).click();

  const programName = `From Template ${Date.now()}`;
  await page.getByLabel("Program name").fill(programName);
  await page.getByLabel("Program start date").fill("2027-01-04");
  await page.getByLabel("Program end date").fill("2027-03-01");
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: "Continue" }).click();

  await expect(page.getByText("From a template", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Create program" }).click();

  await page.waitForURL("**/programs/**");
  await expect(page.getByRole("heading", { name: programName })).toBeVisible();
  // The template's sessions should have been copied in.
  await expect(page.getByText("Week of").first()).toBeVisible();
});
