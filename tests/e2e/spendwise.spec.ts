import { expect, test } from "@playwright/test";

test.describe("SpendWise E2E smoke tests", () => {
  test("landing page renders and redirects unauthenticated dashboard access to login", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(
      page.getByRole("heading", {
        name: /Take control of your money/i,
      }),
    ).toBeVisible();

    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/login/);
  });

  test("demo mode lets user explore dashboard, add transaction, and navigate modules", async ({
    page,
  }) => {
    await page.goto("/login");
    await page
      .getByRole("button", { name: /Launch Demo Mode/i })
      .click();

    await expect(page).toHaveURL(/\/dashboard/);
    await expect(page.getByText(/Development \/ Demo Mode/i)).toBeVisible();
    await expect(page.getByText("₹25,000")).toBeVisible();
    await expect(page.getByText("₹17,500")).toBeVisible();

    // Open Add Transaction modal
    await page.getByRole("button", { name: "Add Transaction" }).first().click();
    await page.getByLabel("Description").fill("Playwright Test Coffee");
    await page.getByLabel("Amount").fill("250");
    await page.getByRole("dialog").getByRole("button", { name: "Add Transaction" }).click();

    await expect(page.getByText("Playwright Test Coffee")).toBeVisible();

    // Navigate to Budgets, Goals, Recurring, Reports
    await page.goto("/budgets");
    await expect(page.getByText("Monthly Food Budget")).toBeVisible();

    await page.goto("/goals");
    await expect(page.getByText("Buy a Laptop")).toBeVisible();

    await page.goto("/recurring");
    await expect(page.getByText("Netflix Standard Plan")).toBeVisible();

    await page.goto("/reports");
    await expect(page.getByText("Reports & Exports")).toBeVisible();
  });
});
