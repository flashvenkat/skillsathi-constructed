import { expect, test } from "@playwright/test";

test.describe("ConstructEd 2026 — Ohm's Law Learning Intelligence E2E", () => {
  test("completes Ohm's Law Circuit Lab, misconception catch, and Explainable Analytics", async ({
    page,
  }, testInfo) => {
    const prefix = testInfo.project.name.includes("mobile") ? "mobile" : "desktop";
    await page.goto("/");

    // Select Ohm's Law ECE module (4th built-in lesson card)
    await expect(page.getByText("Ohm's Law & Circuit Causality (V, I, R)").first()).toBeVisible();
    await page.getByRole("button", { name: "Start Skill" }).nth(3).click();

    // Verify Interactive Circuit Lab renders and computes 12V / 100 Ohm = 0.120 A
    const lab = page.getByTestId("ohms-law-circuit-lab");
    await expect(lab).toBeVisible();
    await expect(page.getByTestId("ohms-current-readout")).toContainText("0.120 A");
    if (prefix === "desktop") {
      await lab.screenshot({ path: "e2e/screenshots/constructed-ohms-lab-desktop.png" });
    }

    // Toggle 12 V / 200 Ohm preset -> halves current to 0.060 A
    await page.getByRole("button", { name: "12 V / 200 Ω" }).click();
    await expect(page.getByTestId("ohms-current-readout")).toContainText("0.060 A");

    // Toggle Short Test (0 Ohm) -> displays short-circuit hazard alert
    await page.getByRole("button", { name: "Short Test (0 Ω)" }).click();
    await expect(page.getByTestId("ohms-circuit-error")).toBeVisible();

    // Open Mastery tab and verify Concept Graph + Explainable Recommendations
    await page.getByRole("button", { name: /4\. Mastery/i }).first().click();
    await expect(page.getByTestId("concept-graph-panel")).toBeVisible();
    await expect(page.getByTestId("explainable-recommendations-panel")).toBeVisible();
    if (prefix === "desktop") {
      await page.screenshot({ path: "e2e/screenshots/constructed-analytics-desktop.png", fullPage: true });
    }
  });
});
