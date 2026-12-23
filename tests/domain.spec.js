import { test, expect } from '@playwright/test'

test('unmuted intro continues the score until the lower-left control pauses it', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/#lily')
  await page.getByLabel('Themes', { exact: true }).click()
  await page
    .locator('.postcard[aria-label="Jujutsu"]')
    .first()
    .evaluate((el) => el.click())
  const film = page.locator('.jj-film video')
  await expect.poll(() => film.evaluate((el) => el.currentTime)).toBeGreaterThan(1.4)
  await film.evaluate((el) => {
    el.currentTime = el.duration - 0.4
  })
  await expect(film).toHaveCount(0)
  const audio = page.locator('main audio')
  await expect(audio).toHaveJSProperty('muted', false)
  await expect.poll(() => audio.evaluate((el) => el.currentTime)).toBeGreaterThan(12.25)
  await page.getByLabel('Mute shrine music', { exact: true }).click()
  await expect(audio).toHaveJSProperty('paused', true)
  await expect(audio).toHaveJSProperty('muted', true)
  const at = await audio.evaluate((el) => el.currentTime)
  await page.waitForTimeout(250)
  expect(await audio.evaluate((el) => el.currentTime)).toBeCloseTo(at, 2)
  await page.getByLabel('Unmute shrine music').click()
  await expect.poll(() => audio.evaluate((el) => el.currentTime)).toBeGreaterThan(at + 0.1)
})

test('muting the intro keeps the shrine silent until manually resumed', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/#lily')
  await page.locator('#skills').waitFor()
  await page.route('**/domain/score.m4a', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 2700))
    await route.continue()
  })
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
  const unmute = page.getByLabel('Unmute shrine music')
  await unmute.click()
  await page.getByLabel('Mute shrine music', { exact: true }).click()
  await expect(audio).toHaveJSProperty('paused', true)
  await expect(audio).toHaveJSProperty('muted', true)
  await page.waitForTimeout(520)
  await expect(audio).toHaveJSProperty('paused', true)
  await unmute.click()
  await expect.poll(() => audio.evaluate((el) => el.currentTime)).toBeGreaterThan(12.18)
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

test('touch skip, pause and theme changes cannot restart the shrine score', async ({ browser }) => {
  const p = await browser.newPage({
    isMobile: true,
    hasTouch: true,
    viewport: { width: 390, height: 844 },
    reducedMotion: 'no-preference',
  })
  try {
    await p.goto('/#lily')
    await p.getByLabel('Themes', { exact: true }).tap()
    await p
      .locator('.postcard[aria-label="Jujutsu"]')
      .first()
      .evaluate((el) => el.click())
    const clip = await p.locator('.jj-film video').elementHandle()
    await expect.poll(() => clip.evaluate((el) => el.currentTime)).toBeGreaterThan(1.5)
    const t = await clip.evaluate((el) => el.currentTime)
    await p.getByRole('button', { name: 'Skip intro' }).tap()
    await expect(p.locator('.jj-film,.jj-seal')).toHaveCount(0)
    expect(await clip.evaluate((el) => el.paused && el.muted && !el.hasAttribute('src'))).toBe(true)
    const audio = p.locator('main audio')
    await expect(audio).toHaveJSProperty('paused', true)
    await expect(audio).toHaveJSProperty('muted', true)
    await expect.poll(() => p.locator('.jj-streaks i').count()).toBeGreaterThan(8)
    const resume = p.getByLabel('Unmute shrine music')
    await resume.tap()
    await expect(audio).toHaveJSProperty('paused', false)
    await expect.poll(() => audio.evaluate((el) => el.currentTime)).toBeGreaterThan(t - 1.34)
    expect(await audio.evaluate((el) => el.currentTime)).toBeLessThan(t + 1)
    await p.getByLabel('Mute shrine music', { exact: true }).tap()
    await expect(audio).toHaveJSProperty('paused', true)
    await expect(audio).toHaveJSProperty('muted', true)
    const position = await audio.evaluate((el) => el.currentTime)
    await p.waitForTimeout(260)
    expect(await audio.evaluate((el) => el.currentTime)).toBeCloseTo(position, 2)
    await resume.tap()
    await expect.poll(() => audio.evaluate((el) => el.currentTime)).toBeGreaterThan(position)
    await p.getByLabel('Themes', { exact: true }).tap()
    await expect(audio).toHaveJSProperty('paused', true)
    await expect(audio).toHaveJSProperty('muted', true)
    await p.evaluate(() => {
      location.hash = 'lily'
    })
    await expect(p.locator('.am-studio')).toBeVisible()
    await expect(audio).toHaveCount(0)
  } finally {
    await p.close()
  }
})
test('the phone hero covers the viewport as the browser bars recede', async ({ browser }) => {
  const p = await browser.newPage({
    isMobile: true,
    hasTouch: true,
    viewport: { width: 390, height: 660 },
    reducedMotion: 'no-preference',
  })
  try {
    await p.addInitScript(() => sessionStorage.setItem('am-visited', '1'))
    await p.goto('/')
    await p.locator('#skills').waitFor()
    await p.evaluate(() => scrollTo(0, 830))
    await p.setViewportSize({ width: 390, height: 790 })
    await expect
      .poll(() => p.locator('.studio-stage').evaluate((el) => el.getBoundingClientRect().bottom))
      .toBeGreaterThanOrEqual(790)
    await p.evaluate(() => scrollTo(0, 1510))
    await expect
      .poll(() => p.locator('#hero').evaluate((el) => el.getBoundingClientRect().bottom))
      .toBeGreaterThan(789)
  } finally {
    await p.close()
  }
})
