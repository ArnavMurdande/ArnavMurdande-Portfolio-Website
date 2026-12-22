import { test, expect } from '@playwright/test'

test('Jujutsu postcard plays through black, then leaves the shrine silent', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/#lily')
  await page.locator('#skills').waitFor()
  await page.evaluate(() => scrollTo(0, document.body.scrollHeight))
  const card = page.locator('.postcard[aria-label="Jujutsu"]').first()
  await expect(card.locator('img')).toHaveAttribute('src', '/domain/shibuya.webp')
  await card.evaluate((el) => el.click())
  const video = page.locator('.jj-film video')
  await expect.poll(() => video.evaluate((el) => el.currentTime)).toBeGreaterThan(1.3)
  expect(await video.evaluate((el) => el.muted)).toBe(false)
  await page.getByLabel('Mute intro', { exact: true }).click()
  expect(await video.evaluate((el) => el.muted)).toBe(true)
  await video.evaluate((el) => {
    el.currentTime = el.duration - 0.42
  })
  await expect(video).toHaveCount(0)
  await expect(page.locator('.jj-domain')).toBeVisible()
  const audio = page.locator('.theme-sorcery main audio')
  expect(await audio.evaluate((el) => el.paused)).toBe(true)
  await page.getByLabel('Unmute shrine music').click()
  await expect.poll(() => audio.evaluate((el) => el.currentTime)).toBeGreaterThan(12.02)
  await page.getByLabel('Mute shrine music', { exact: true }).click()
  await expect.poll(() => audio.evaluate((el) => el.paused)).toBe(true)
})

test('all seals and portraits change with the portfolio records and hold cuts preserve layout', async ({
  page,
}) => {
  await page.goto('/#sorcery')
  await page.setViewportSize({ width: 375, height: 812 })
  const positions = new Set()
  for (let i = 0; i < 6; i++) {
    await expect(page.locator('#skills [aria-pressed="true"]')).toHaveText(String(i + 1).padStart(2, '0'))
    await expect(page.locator('.jj-sign i')).toHaveCount(4)
    for (const value of await page
      .locator('.jj-sign i')
      .evaluateAll((els) => els.map((el) => el.style.backgroundPosition)))
      positions.add(value)
    await page.getByRole('button', { name: 'Next · Skills' }).click()
  }
  expect(positions.size).toBe(24)
  const title = page.locator('#skills h3')
  await title.scrollIntoViewIfNeeded()
  const initial = await page.locator('#experience').boundingBox()
  await title.hover()
  await page.mouse.down()
  await expect(title).toHaveAttribute('data-cleaved', 'true')
  await page.mouse.up()
  await expect(title).toBeHidden()
  expect((await page.locator('#experience').boundingBox()).y).toEqual(initial.y)
  for (const [id, n, final] of [
    ['experience', 3, 'Hollow Purple'],
    ['projects', 8, 'Mahoraga'],
    ['awards', 2, 'Sukuna · Heian era'],
    ['credentials', 6, 'Mahoraga'],
  ]) {
    const section = page.locator('#' + id)
    await expect(section.locator('.jj-dots button')).toHaveCount(n)
    await section.locator('.jj-dots button').last().click()
    await expect(section.getByRole('img')).toHaveAttribute('aria-label', final)
  }
})

test('fire gates contact, leaves blank history and allows a fresh postcard replay', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/#sorcery')
  await page.locator('#interests').waitFor()
  await expect(page.locator('.exit-print')).toHaveCount(0)
  await page.evaluate(() => scrollTo(0, document.body.scrollHeight))
  await expect(page.locator('.jj-fire')).toBeVisible()
  await expect(page.locator('.atlas')).toHaveCount(0)
  await expect(page.locator('.jj-white')).toBeVisible()
  await expect(page.locator('html')).toHaveCSS('overflow', 'hidden')
  await expect(page.locator('.portfolio')).toHaveAttribute('data-ending', 'ash')
  await expect(page.locator('.exit-print a')).toBeInViewport()
  await page.evaluate(() => scrollTo(0, 0))
  await expect(page.locator('#hero')).toBeHidden()
  await expect(page.locator('.dock-wrap')).toBeVisible()
  await expect(page.locator('.jj-rail')).toBeVisible()
  await expect(page.locator('.jj-audio')).toHaveCount(0)
  await page.evaluate(() => scrollTo(0, document.body.scrollHeight))
  const card = page.locator('.postcard[aria-label="Jujutsu"][tabindex="0"]').first()
  await card.evaluate((el) => el.click())
  await page.getByRole('button', { name: 'Skip intro' }).click()
  await expect(page.locator('.jj-film')).toHaveCount(0)
  await expect(page.locator('#hero')).toBeInViewport()
  await expect(page.locator('#skills h3')).toBeVisible()
  await page.evaluate(() => (location.hash = 'lily'))
  await expect(page.locator('.am-studio')).toBeVisible()
  await expect(page.locator('.jj-domain,.jj-rail,.jj-audio,.jj-streaks')).toHaveCount(0)
})
