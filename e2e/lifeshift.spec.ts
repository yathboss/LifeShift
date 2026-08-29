import { expect, test } from "@playwright/test"

test("a player can enter Founder at 22 and reach a reflection", async ({ page }) => {
  test.setTimeout(90_000)
  await page.goto("/")
  await expect(page.getByRole("heading", { name: /what would you do in their place/i })).toBeVisible()
  await page.getByRole("link", { name: /explore lifeshifts/i }).first().click()
  await page.getByRole("link", { name: /founder at 22/i }).first().click()
  await page.getByRole("link", { name: /enter this life/i }).click()
  await page.getByRole("link", { name: /begin/i }).click()
  await expect(page).toHaveURL(/\/play\/founder-at-22/, { timeout: 30_000 })

  for (let chapter = 1; chapter <= 5; chapter += 1) {
    await expect(page.getByText(new RegExp(`anchor ${chapter} of 5`, "i"))).toBeVisible({ timeout: 20_000 })
    await page.getByRole("button", { name: /choose:/i }).first().click()
    await page.getByRole("button", { name: /continue|see your lifeshift/i }).click()
  }

  await expect(page).toHaveURL(/\/results\/founder-at-22/, { timeout: 30_000 })
  await expect(page.getByRole("heading", { name: /your lifeshift/i })).toBeVisible()
  await expect(page.getByText(/your choice vs original choice/i)).toBeVisible()
  await page.getByRole("button", { name: /restart lifeshift/i }).click()
  await expect(page.getByRole("dialog", { name: /restart this lifeshift/i })).toBeVisible()
  await page.getByRole("button", { name: /keep current journey/i }).click()
})

test("the explore page filters experiences without an endless feed", async ({ page }) => {
  await page.goto("/explore")
  await page.getByRole("button", { name: "Technology" }).click()
  await expect(page.getByRole("link", { name: /first night on call/i })).toBeVisible()
  await expect(page.getByRole("link", { name: /founder at 22/i })).toHaveCount(0)
})

test("investigation unlocks a state-gated customer response", async ({ page }) => {
  await page.goto("/play/founder-at-22")
  await page.getByRole("button", { name: /choose: investigate the outage history first/i }).click()
  await expect(page.getByRole("heading", { name: /incidents share one root cause/i })).toBeVisible()
  await expect(page.getByText(/engineering incident report/i).first()).toBeVisible()
  await page.getByRole("button", { name: /^continue$/i }).click()
  await expect(page.getByRole("button", { name: /choose: present the root cause and six-day remediation plan/i })).toBeVisible()
})

test("a relationship-heavy independent path resolves from actual state", async ({ page }) => {
  await page.goto("/play/founder-at-22")
  for (const choice of [
    /handle the escalation personally/i,
    /offer equity and technical leadership/i,
    /reject the investment/i,
    /listen and reset founder responsibilities/i,
    /put reliability and relationships first/i,
  ]) {
    await page.getByRole("button", { name: new RegExp(`choose:.*${choice.source}`, "i") }).click()
    await page.getByRole("button", { name: /continue|see your lifeshift/i }).click()
  }
  await expect(page).toHaveURL(/\/results\/founder-at-22/)
  await expect(page.getByRole("heading", { name: /built to endure without surrendering the center/i })).toBeVisible()
  await expect(page.getByText(/where your company actually landed/i)).toBeVisible()
})

test("production player keeps the development inspector hidden", async ({ page }) => {
  await page.goto("/play/founder-at-22")
  await expect(page.getByRole("button", { name: /debug/i })).toHaveCount(0)
})

test("mock AI supports grounded chat and a natural-language action without a key", async ({ page }) => {
  await page.goto("/play/founder-at-22")

  await page.locator("button:visible").filter({ hasText: "Messages" }).first().click()
  await page.getByLabel(/reply to rohan/i).fill("Tell me exactly what broke last night.")
  await page.getByRole("button", { name: /send message/i }).click()
  await expect(page.getByText(/make the commitment concrete/i)).toBeVisible({ timeout: 15_000 })
  await expect(page.getByText(/mock ai mode is active/i)).toHaveCount(0)

  await page.getByLabel(/describe another available approach/i).fill("Ask Rohan for the exact outage root cause before calling Sarah.")
  await page.getByRole("button", { name: /submit custom decision/i }).click()
  await expect(page.getByRole("heading", { name: /incidents share one root cause/i })).toBeVisible({ timeout: 15_000 })
  await expect(page.getByRole("button", { name: /why did this happen/i })).toBeVisible()
})

test("LifeOS resources stay synchronized across notifications, files, calls, and calendar", async ({ page }) => {
  await page.goto("/play/founder-at-22")

  await page.getByRole("button", { name: /notifications, 1 unread/i }).click()
  await page.getByRole("dialog").getByRole("button", { name: /novaretail escalation/i }).click()
  await expect(page.getByRole("heading", { name: /urgent: production reliability/i })).toBeVisible()
  await expect(page.getByRole("button", { name: "Email", exact: true })).toBeVisible()

  if (await page.locator("button:visible").filter({ hasText: /^Files$/ }).count() === 0) {
    await page.getByRole("button", { name: "More" }).click()
  }
  await page.locator("button:visible").filter({ hasText: /^Files$/ }).first().click()
  await page.getByRole("button", { name: /incident-report-143\.pdf/i }).click()
  await expect(page.getByText("Scenario document")).toBeVisible()
  await expect(page.getByText(/database connection pool exhaustion/i).first()).toBeVisible()

  await page.getByRole("button", { name: /^Calls/ }).filter({ visible: true }).first().click()
  await page.getByRole("button", { name: /accept/i }).click()
  await expect(page.getByText("resolved", { exact: true })).toBeVisible()

  if (await page.locator("button:visible").filter({ hasText: /^Calendar$/ }).count() === 0) {
    await page.getByRole("button", { name: "More" }).click()
  }
  await page.locator("button:visible").filter({ hasText: /^Calendar$/ }).first().click()
  await expect(page.getByText("completed", { exact: true })).toBeVisible()
})

test("a normal story becomes a playable generated LifeShift", async ({ page }) => {
  test.setTimeout(90_000)
  await page.goto("/create")
  await expect(page.getByRole("heading", { name: /tell us what happened/i })).toBeVisible()
  await page.getByRole("button", { name: /load ₹35 lpa demo story/i }).click()
  await page.getByRole("button", { name: /turn into a lifeshift/i }).click()

  await expect(page).toHaveURL(/\/create\/draft-/, { timeout: 30_000 })
  await expect(page.getByText(/lifeshift studio/i).first()).toBeVisible()
  await page.getByRole("button", { name: /review decisions/i }).click()
  await expect(page.getByText(/the job offer|tell the family/i).first()).toBeVisible()
  await page.getByRole("button", { name: /4\. preview/i }).click()
  await page.getByRole("link", { name: /preview lifeshift/i }).click()

  await expect(page).toHaveURL(/\/play\/generated\/draft-/, { timeout: 30_000 })
  await expect(page.getByText(/anchor 1 of 4/i)).toBeVisible({ timeout: 20_000 })
  await expect(page.getByRole("link", { name: /back to studio/i })).toBeVisible()
  await page.locator("button:visible").filter({ hasText: "Messages" }).first().click()
  await page.getByLabel(/reply to karan/i).fill("What matters most to you about this choice?")
  await page.getByRole("button", { name: /send message/i }).click()
  await expect(page.getByText(/make (?:the commitment|your next step) concrete/i)).toBeVisible()

  for (let decision = 1; decision <= 4; decision += 1) {
    await page.getByRole("button", { name: /choose:/i }).first().click()
    await page.getByRole("button", { name: /continue|see your lifeshift/i }).click()
  }

  await expect(page).toHaveURL(/\/results\/generated\/draft-/, { timeout: 30_000 })
  await expect(page.getByRole("heading", { name: /your lifeshift/i })).toBeVisible()
  await expect(page.getByText(/reflection/i).first()).toBeVisible()
  await expect(page.getByRole("link", { name: /back to studio/i })).toBeVisible()

  await page.goto("/admin/stories")
  await expect(page.getByRole("heading", { name: /submitted stories/i })).toBeVisible()
  await expect(page.getByText("The ₹35 LPA Decision")).toBeVisible()
  await page.getByRole("button", { name: /approve the ₹35 lpa decision/i }).click()
  await expect(page.getByText("ready", { exact: true })).toBeVisible()
})
