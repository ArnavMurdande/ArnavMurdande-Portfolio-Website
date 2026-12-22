import { test, expect } from '@playwright/test'

test('3D device and flower, glass background, responsive notebook and monitor', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('.hardware')).toHaveAttribute('data-model', 'mac')
  await expect(page.locator('.bloom')).toHaveAttribute('data-ready', 'true')
  await page.locator('.scroll-enter').click()
  await expect(page.locator('.dock-wrap')).toHaveClass(/visible/)
  await expect(page.locator('#hero')).toBeInViewport({ ratio: 0.99 })
  await expect(page.locator('.dock-links')).toHaveCount(0)
  await page.getByRole('button', { name: 'Menu', exact: true }).click()
  await page.locator('.jump-list').getByText('Projects').click()
  await expect(page.locator('.am-mac .am-screen')).toBeVisible()
  await expect(page.locator('.entrance')).toHaveClass(/past-hero/)
  await expect(page.locator('.am-keys')).toBeHidden()
  await page.getByRole('button', { name: 'Next project page' }).click()
  await expect(page.locator('.am-screen')).toContainText('Lingual')
  await page.setViewportSize({ width: 390, height: 844 })
  await expect(page.locator('.hardware')).toHaveAttribute('data-model', 'phone')
  await expect(page.locator('.am-keys')).toBeVisible()
  await expect(page.locator('.am-journal .am-binding')).toBeVisible()
  for (const width of [320, 390, 430]) {
    await page.setViewportSize({ width, height: 740 })
    const entry = page.locator('.am-entry')
    await expect(entry).toBeVisible()
    expect(await entry.evaluate((el) => el.scrollHeight - el.clientHeight)).toBeLessThanOrEqual(1)
  }
})
test('dock hover animations, fixed hero pose and still contact artwork', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/#lily')
  const bloom = page.locator('.bloom[data-ready=true]')
  await expect(bloom).toBeVisible()
  await page.evaluate(() => document.fonts.ready)
  const initial = await bloom.screenshot()
  await page.mouse.move(1011, 231)
  await page.waitForTimeout(240)
  expect((await bloom.screenshot()).equals(initial)).toBe(true)
  const github = page.locator('.dock .github')
  const response = page.waitForResponse((r) => r.url().endsWith('/art/github.png'))
  await github.hover()
  expect((await (await response).body()).includes('acTL')).toBe(true)
  await expect(github.locator('svg')).toBeHidden()
  const linkedin = page.locator('.dock .linkedin')
  const rect = linkedin.locator('rect')
  const fill = await rect.evaluate((e) => getComputedStyle(e).fill)
  await linkedin.hover()
  await expect(rect).toBeVisible()
  await expect(rect).toHaveCSS('fill', fill)
  await expect(linkedin.locator('.in-dot')).toHaveCSS('animation-name', 'in-hop')
  await page.locator('.resume').hover()
  await expect(page.locator('.resume-roll span').first()).toHaveCSS('animation-name', 'roll-letter')
  await expect(page.locator('.exit-lily img')).toHaveAttribute('src', '/art/porcelain.webp')
})
test('tilt, notch-free devices, full-screen scroll hold and theme postcards', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.addInitScript(() => sessionStorage.setItem('am-visited', '1'))
  await page.goto('/')
  await expect(page.locator('.hardware')).toHaveAttribute('data-model', 'mac')
  const hero = page.locator('#hero')
  const notch = () => hero.evaluate((el) => getComputedStyle(el, '::after').content)
  expect(await notch()).toBe('none')
  await page.mouse.move(640, 360)
  await page.mouse.down()
  for (const y of [70, 660]) {
    await page.mouse.move(820, y)
    await expect(hero).toHaveAttribute('style', y === 70 ? /rotateX\(-/ : /rotateX\(0/)
    await expect(hero).toBeInViewport({ ratio: 0.99 })
  }
  await page.mouse.up()
  await expect(hero).toHaveCSS('transform', 'none')
  for (const [width, height] of [
    [1366, 800],
    [390, 844],
  ]) {
    await page.setViewportSize({ width, height })
    const phone = width <= height
    if (phone) {
      await page.evaluate(() => scrollTo(0, 0))
      await expect.poll(notch).toBe('none')
      await page.evaluate(() => scrollTo(0, innerHeight * 1.1))
      await expect
        .poll(() => hero.evaluate((el) => el.getBoundingClientRect().width / innerWidth))
        .toBeLessThan(0.93)
      await expect
        .poll(() => hero.evaluate((el) => el.getBoundingClientRect().width / innerWidth))
        .toBeGreaterThan(0.77)
      expect(await notch()).toBe('none')
    }
    await page.evaluate((k) => scrollTo(0, innerHeight * k), phone ? 2.94 : 1.47)
    await expect.poll(() => hero.evaluate((el) => el.getBoundingClientRect().width)).toBeCloseTo(width, 0)
    await expect(hero).toHaveCSS('height', height + 'px')
    expect(await notch()).toBe('none')
    await expect(page.locator('.typeset')).toHaveCSS('opacity', '1')
    await expect(page.locator('#skills')).not.toBeInViewport()
    await page.evaluate((k) => scrollTo(0, innerHeight * k), phone ? 3.385 : 1.8)
    await expect
      .poll(() => page.locator('.typeset').evaluate((e) => Number(getComputedStyle(e).opacity)))
      .toBeCloseTo(0.46, 1)
  }
  await page.locator('.dock [aria-label="Themes"]').click()
  for (const [name, file] of [
    ['Arcade', 'arcade-city'],
    ['Mumbai', 'mumbai'],
  ]) {
    const card = page.locator(`.postcard[aria-label="${name}"] img`).first()
    await expect(card).toHaveAttribute('src', `/art/${file}.webp`)
  }
  await expect(page.locator('.postcard[aria-label="Minimal"] img').first()).toHaveAttribute(
    'src',
    '/art/porcelain.webp',
  )
})
test('compact player survives collapse, supports pointer drag and shows no scrollbar', async ({ page }) => {
  await page.goto('/#lily')
  await page.locator('.audio-toggle').click()
  await page.locator('.songs button').first().click()
  await expect(page.locator('.song-video iframe')).toBeVisible()
  await page.getByLabel('Minimize player').click()
  await expect(page.locator('.music-pane')).toHaveAttribute('data-side', 'right')
  const hasScrollbar = await page
    .locator('.music-pane')
    .evaluate((el) => getComputedStyle(el).overflow !== 'hidden' || el.scrollHeight > el.clientHeight + 1)
  expect(hasScrollbar).toBe(false)
  const grip = await page.locator('.song-grip').boundingBox()
  await page.mouse.move(grip.x + 10, grip.y + 10)
  await page.mouse.down()
  await page.mouse.move(13, 120, { steps: 6 })
  await page.mouse.up()
  await expect(page.locator('.music-pane')).toHaveAttribute('data-side', 'left')
  await page.getByLabel('Expand player').click()
  await page.getByLabel('Close music').click()
  await expect(page.locator('.music-pane')).toHaveClass(/mini/)
  await expect(page.locator('.song-video iframe')).toBeVisible()
  await page.getByLabel('Hide and pause player').click()
  await expect(page.locator('.music-pane')).toHaveCount(0)
  await expect(page.locator('.song-video iframe')).toHaveCount(0)
  await expect(page.locator('.music-edge-tab')).toBeVisible()
  await page.getByLabel('Show and resume player').click()
  await expect(page.locator('.music-pane')).toHaveClass(/mini/)
  await expect(page.locator('.song-video iframe')).toBeVisible()
})
test('monitor keeps all eight project files inside its glass and restores selection', async ({ page }) => {
  await page.goto('/#lily')
  const screen = page.locator('.am-screen')
  await screen.focus()
  const reader = screen.getByRole('article')
  for (let i = 0; i < 8; i++) {
    const selected = await screen.locator('[aria-current="true"]').textContent()
    await page.keyboard.press('Enter')
    await expect(reader).toBeFocused()
    await expect(page.locator('dialog[open]')).toHaveCount(0)
    await expect(reader.locator('li').first()).toBeVisible()
    await expect(reader.locator('strong')).toBeVisible()
    await expect(reader).toHaveAttribute('data-more', 'true')
    await page.keyboard.press('End')
    await expect(reader).toHaveAttribute('data-more', 'false')
    await expect(reader.locator('.am-actions')).toBeInViewport()
    await page.keyboard.press('Escape')
    await expect(screen.locator('[aria-current="true"]')).toHaveText(selected)
    await page.keyboard.press('ArrowDown')
  }
  await page.setViewportSize({ width: 360, height: 740 })
  await page.getByText('LLMDEX', { exact: true }).click()
  await page.getByRole('button', { name: 'Scroll project down' }).click()
  expect(await reader.evaluate((el) => el.scrollTop)).toBeGreaterThan(0)
  await page.keyboard.press('End')
  await expect(reader.getByText('Live demo')).toBeInViewport()
  await page.getByRole('button', { name: 'Back to projects' }).click()
  await expect(screen.locator('[aria-current="true"]')).toHaveText('LLMDEX')
})
test('enlarged certificate fits without internal scrolling', async ({ page }) => {
  await page.goto('/#lily')
  await page.locator('.am-framed').click()
  const dialog = page.locator('.am-enlarged')
  for (const [width, height] of [
    [1488, 702],
    [320, 568],
    [390, 844],
    [812, 375],
    [568, 320],
  ]) {
    await page.setViewportSize({ width, height })
    await expect(dialog.locator('img')).toBeInViewport({ ratio: 0.99 })
    expect(await dialog.evaluate((el) => el.scrollHeight - el.clientHeight)).toBeLessThanOrEqual(1)
    await expect(dialog.getByRole('button', { name: 'Close' })).toBeInViewport()
  }
})
test('device fallback still supports navigation without WebGL2', async ({ page }) => {
  await page.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (key, ...args) {
      return key === 'webgl2' ? null : get.call(this, key, ...args)
    }
  })
  await page.goto('/')
  await expect(page.locator('.rim')).toBeVisible()
  await expect(page.locator('#hero img')).toBeVisible()
  await page.locator('.scroll-enter').click()
  await page.locator('.down-hint').click()
  await expect(page.locator('#skills')).toBeInViewport()
})
