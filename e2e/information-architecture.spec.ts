import { mkdir } from "node:fs/promises"
import { expect, test } from "@playwright/test"

test("Home explains the product without duplicating the experience library", async ({ page }, testInfo) => {
  await mkdir("artifacts", { recursive: true })
  await page.goto("/")

  await expect(page.locator('main[data-page-role="product-overview"]')).toBeVisible()
  await expect(page.getByRole("heading", { name: /why this is different/i })).toBeVisible()
  await expect(page.getByRole("heading", { name: /how lifeshift works/i })).toBeVisible()
  await expect(page.getByRole("heading", { name: /featured lives/i })).toHaveCount(0)
  await expect(page.locator('main a[href^="/experience/"]')).toHaveCount(0)
  await page.screenshot({ path: `artifacts/${testInfo.project.name}-product-home.png`, fullPage: true })
})

test("Explore is the one complete library and renders each Life once", async ({ page }, testInfo) => {
  await mkdir("artifacts", { recursive: true })
  await page.goto("/explore")

  await expect(page.locator('main[data-page-role="experience-library"]')).toBeVisible()
  const cards = page.locator('main a[href^="/experience/"]')
  await expect(cards).toHaveCount(7)
  expect(await cards.evaluateAll((items) => new Set(items.map((item) => item.getAttribute("href"))).size)).toBe(7)
  await expect(cards.locator('img[data-scenario-image="true"]')).toHaveCount(7)
  await page.screenshot({ path: `artifacts/${testInfo.project.name}-unique-library.png`, fullPage: true })
})

test("the public journey gives every route one explicit responsibility", async ({ page }) => {
  const routes = [
    ["/experience/founder-at-22", "experience-briefing"],
    ["/enter/founder-at-22", "identity-transition"],
    ["/play/founder-at-22", "interactive-simulation"],
    ["/results/founder-at-22", "outcome-reflection"],
    ["/create", "story-intake"],
  ] as const

  for (const [route, role] of routes) {
    await page.goto(route)
    await expect(page.locator(`main[data-page-role="${role}"]`)).toBeVisible()
  }

  await page.goto("/experience/starting-over")
  await expect(page.locator('main a[href="/explore"]')).toHaveCount(1)
  await expect(page.getByText(/status · editorial development/i)).toBeVisible()
})
