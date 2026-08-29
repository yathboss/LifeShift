import { mkdir } from "node:fs/promises"
import { expect, test } from "@playwright/test"

test("landing is image-led and motion-aware", async ({ page }) => {
  await page.goto("/")

  const scenarioImages = page.locator("main img[data-scenario-image]")
  await expect(scenarioImages).toHaveCount(1)
  await expect(scenarioImages.first()).toBeVisible()

  const animatedHero = page.locator('[data-motion="hero-media"]')
  await expect(animatedHero).toBeVisible()
  expect(await animatedHero.evaluate((element) => getComputedStyle(element).animationName)).not.toBe("none")

  await page.emulateMedia({ reducedMotion: "reduce" })
  expect(await animatedHero.evaluate((element) => Number.parseFloat(getComputedStyle(element).animationDuration))).toBeLessThanOrEqual(0.001)
})

test("every published Life has an image and the header has one creator action", async ({ page }, testInfo) => {
  await mkdir("artifacts", { recursive: true })
  await page.goto("/explore")

  const imageCoverage = await page.locator('main a[href^="/experience/"]').evaluateAll((cards) => {
    const uniqueCards = new Map(cards.map((card) => [card.getAttribute("href"), card]))
    return {
      total: uniqueCards.size,
      missing: [...uniqueCards.entries()]
        .filter(([, card]) => !card.querySelector('img[data-scenario-image="true"]'))
        .map(([href]) => href),
    }
  })
  expect(imageCoverage.total).toBe(7)
  expect(imageCoverage.missing).toEqual([])
  await expect.poll(() => page.locator('main img[data-scenario-image="true"]').evaluateAll((images) =>
    images.filter((image) => {
      const bounds = image.getBoundingClientRect()
      const isInViewport = bounds.bottom > 0 && bounds.top < window.innerHeight
      return isInViewport && (!(image instanceof HTMLImageElement) || !image.complete || image.naturalWidth === 0)
    }).length
  )).toBe(0)

  const creatorActions = page.locator('header a[href="/create"]')
  await expect(creatorActions).toHaveCount(1)
  await expect(creatorActions).toHaveText(/share your story/i)
  await expect(page.getByRole("link", { name: /create a lifeshift/i })).toHaveCount(0)
  await page.screenshot({ path: `artifacts/${testInfo.project.name}-explore-phase2.png`, fullPage: false })
})

test("landing uses the playful neo-brutalist visual system", async ({ page }) => {
  await page.goto("/")

  const styles = await page.evaluate(() => {
    const heading = document.querySelector("h1")
    const primaryAction = document.querySelector('main a[href="/explore"]')
    const experienceCard = document.querySelector("article")

    if (!heading || !primaryAction || !experienceCard) throw new Error("Landing page visual targets are missing")

    const bodyStyle = getComputedStyle(document.body)
    const headingStyle = getComputedStyle(heading)
    const actionStyle = getComputedStyle(primaryAction)
    const cardStyle = getComputedStyle(experienceCard)

    return {
      bodyBackground: bodyStyle.backgroundColor,
      bodyColor: bodyStyle.color,
      headingBackground: headingStyle.backgroundImage,
      headingWeight: headingStyle.fontWeight,
      actionBorder: actionStyle.borderTopWidth,
      actionRadius: actionStyle.borderTopLeftRadius,
      actionShadow: actionStyle.boxShadow,
      cardBorder: cardStyle.borderTopWidth,
      cardRadius: cardStyle.borderTopLeftRadius,
      cardShadow: cardStyle.boxShadow,
    }
  })

  expect(styles).toMatchObject({
    bodyBackground: "rgb(251, 248, 239)",
    bodyColor: "rgb(23, 32, 51)",
    headingBackground: "none",
    headingWeight: "900",
    actionBorder: "2px",
    actionRadius: "14px",
    cardBorder: "2px",
    cardRadius: "24px",
  })
  expect(styles.actionShadow).not.toBe("none")
  expect(styles.cardShadow).not.toBe("none")
})

test("landing and player stay inside the target viewport", async ({ page }, testInfo) => {
  await mkdir("artifacts", { recursive: true })
  await page.goto("/")
  await expect(page.getByRole("heading", { name: /what would you do in their place/i })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true)
  await page.screenshot({ path: `artifacts/${testInfo.project.name}-landing.png`, fullPage: false })

  await page.goto("/create")
  await expect(page.getByRole("heading", { name: /tell us what happened/i })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true)
  await page.screenshot({ path: `artifacts/${testInfo.project.name}-creator.png`, fullPage: false })
  await page.getByRole("button", { name: /load ₹35 lpa demo story/i }).click()
  await page.getByRole("button", { name: /turn into a lifeshift/i }).click()
  await expect(page).toHaveURL(/\/create\/draft-/, { timeout: 30_000 })
  await expect(page.getByText(/lifeshift studio/i).first()).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true)
  await page.screenshot({ path: `artifacts/${testInfo.project.name}-studio.png`, fullPage: false })

  await page.goto("/play/founder-at-22")
  await expect(page.getByText(/anchor 1 of 5/i)).toBeVisible({ timeout: 20_000 })
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true)

  if (testInfo.project.name === "mobile") {
    await expect(page.getByRole("button", { name: "More" })).toBeVisible()
  } else {
    await expect(page.getByRole("navigation", { name: "Life modules" })).toBeVisible()
  }

  await page.screenshot({ path: `artifacts/${testInfo.project.name}-player.png`, fullPage: false })
})
