import { expect, test } from '@playwright/test'
import { setup, input, step } from '../src/seaEngine'
import { advance, finish } from '../src/racePhysics'

test('the same drawing survives Finish, Enlarge, changing rooms and reload', async ({ page }) => {
  await page.goto('/#impasto')
  const s = page.locator('#skills')
  await expect(page.locator('#hero img')).toHaveAttribute('src', '/art/impasto-tile.webp')
  await s.getByRole('button', { name: 'Paint', exact: true }).click()
  await s.getByLabel('Pencil', { exact: true }).click()
  await s.getByLabel('Cobalt').click()
  const layer = s.locator('.w-scribble')
  await layer.click()
  const ink = () =>
    layer.evaluate((c) =>
      c
        .getContext('2d')
        .getImageData(630, 630, 20, 20)
        .data.some((v) => v),
    )
  expect(await ink()).toBe(true)
  await s.getByLabel('Undo').click()
  expect(await ink()).toBe(false)
  await s.getByLabel('Redo').click()
  await s.getByText('Finish').click()
  await s.getByText('Enlarge').click()
  await expect(s.locator('dialog .w-scribble')).toBeVisible()
  await s.locator('dialog').getByText('Paint', { exact: true }).click()
  await expect(s.locator('dialog').getByLabel('Pencil', { exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await expect(s.locator('dialog').getByLabel('Cobalt')).toHaveAttribute('aria-pressed', 'true')
  await s.locator('dialog').getByText('Finish').click()
  expect(await ink()).toBe(true)
  await page.keyboard.press('Escape')
  await s.getByRole('button', { name: 'Next · Skills' }).click()
  await expect(layer).toHaveCount(0)
  await page.reload()
  expect(await ink()).toBe(true)
})
test('ship, spin, badge row and actual tile swaps', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await page.goto('/#voyage')
  const dial = page.getByRole('slider', { name: 'Skill compass' })
  await dial.click()
  await expect(dial).not.toHaveAttribute('aria-valuenow', '1')
  await page.locator('.w-isles button').nth(3).click()
  await expect(page.locator('.w-isles button').nth(3).locator('svg')).toHaveCount(1)
  const chips = page.locator('#credentials .w-coins button')
  expect(await chips.evaluateAll((els) => new Set(els.map((el) => el.offsetTop)).size)).toBe(1)
  for (let i = 0; i < 6; i++) {
    await page.getByRole('button', { name: 'Hint' }).click()
    const pair = page.locator('.pearl-grid .gleam')
    await expect(pair).toHaveCount(2)
    const [a, b] = await pair.elementHandles()
    await a.click()
    await b.click()
    await expect(chips.nth(i)).toHaveAttribute('aria-pressed', 'true')
    await expect(pair).toHaveCount(0)
    await expect(page.locator('.medal-tray button:enabled')).toHaveCount(i + 1)
  }
  await page.reload()
  const medals = page.locator('.medal-tray button:enabled')
  await expect(medals).toHaveCount(6)
  await medals.nth(2).click()
  await expect(chips.nth(2)).toHaveAttribute('aria-pressed', 'true')
})
test('race simulation supports passing, braking and the finish', () => {
  const g = {
    clock: 0,
    charge: 1,
    dist: 0,
    dir: 0,
    aim: null,
    x: 0,
    speed: 42,
    lean: 0,
    stun: 0,
    flash: 0,
    streak: 0,
    rivals: [{ dist: 20, x: 0, speed: 50 }],
    gates: [{ x: 0, dist: 10, name: 'SQL' }],
  }
  let pickups = 0
  for (let i = 0; i < 60; i++) advance(g, 1 / 120, () => pickups++)
  expect(pickups).toBe(1)
  const speed = g.speed
  g.brake = true
  for (let i = 0; i < 40; i++) advance(g, 1 / 120, () => {})
  expect(g.speed).toBeLessThan(speed)
  g.brake = false
  g.turbo = true
  g.aim = 300
  for (let i = 0; i < 4800 && g.dist < finish; i++) advance(g, 1 / 120, () => {})
  expect(g.dist).toBeGreaterThanOrEqual(finish)
  expect(g.rank).toBe(1)
})
test('Mumbai rider remains attached to the viewport after scrolling', async ({ page }) => {
  await page.clock.install()
  await page.goto('/#mumbai')
  await page.locator('#skills').waitFor()
  await page.clock.fastForward(61000)
  const rider = page.locator('.w-road svg')
  await expect(rider).toBeVisible()
  for (const id of ['skills', 'awards']) {
    await page.locator('#' + id).scrollIntoViewIfNeeded()
    const box = await rider.boundingBox()
    expect(box.y + box.height).toBeCloseTo(800, 0)
    expect(await rider.locator('.trouser').first().getAttribute('d')).not.toContain('NaN')
  }
})

test('phone games centre on launch and pause away from the viewport', async ({ browser }) => {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    reducedMotion: 'reduce',
  })
  const page = await context.newPage()
  await page.goto('/#voyage')
  for (const id of ['education', 'awards']) {
    const box = page.locator('#' + id + ' .sea-box')
    await box.getByRole('button', { name: 'Play' }).tap()
    await expect(box.locator('canvas')).toBeInViewport({ ratio: 0.98 })
    await box.locator('canvas').tap()
    await page.locator('#credentials .pearl-grid').scrollIntoViewIfNeeded()
    await expect(box.getByRole('button', { name: 'Resume' })).toBeVisible()
  }
  await page.goto('/#race')
  await page.locator('.pg-readout button').first().tap()
  const steer = page.getByLabel('Steer left')
  await expect(steer).toBeVisible()
  await steer.tap()
  await page.getByLabel('Expand race').tap()
  await expect(steer).toBeInViewport()
  await page.getByLabel('Exit large race').tap()
  await page.setViewportSize({ width: 844, height: 390 })
  await expect(page.locator('.race-wide canvas')).toBeVisible()
  await expect(steer).toBeInViewport()
  await expect(page.locator('.race-wide canvas')).toBeInViewport({ ratio: 0.98 })
  await page.getByLabel('Exit large race').tap()
  await context.close()
})

test('painting motion appears after settling and respects reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/#impasto')
  const layer = page.locator('#hero .w-glints')
  test.skip(
    !(await page.evaluate(() => !!document.createElement('canvas').getContext('webgl'))),
    'WebGL unavailable',
  )
  await expect(layer).toHaveCSS('opacity', '0.94', { timeout: 8000 })
  await page.evaluate(() => scrollBy(0, 120))
  await page.waitForTimeout(260)
  expect(await layer.evaluate((e) => Number(getComputedStyle(e).opacity))).toBeGreaterThan(0.93)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(layer).toHaveCSS('opacity', '0')
})

test('Orchard requires swipe paths, detects fast cuts and removes a heart on mines', () => {
  const g = setup(false, true)
  input(g, 155, 167, 'down')
  input(g, 155, 167, 'up')
  expect(g.score).toBe(0)
  input(g, 60, 167, 'down')
  input(g, 248, 167, 'up')
  expect(g.score).toBe(1)
  expect(g.fx.filter((p) => p.dir)).toHaveLength(2)
  input(g, 410, 352, 'down')
  input(g, 596, 352, 'up')
  expect(g.lives).toBe(2)
})
test('Fleet shots travel, respect reload, break armour and penalize rescue boat hits', () => {
  const g = setup(true, true)
  g.spawn = 12
  for (const t of g.targets) t.base = t.y
  const fire = (x) => input(g, x, 180, 'up')
  const advanceTime = () => {
    for (let i = 0; i < 25; i++) step(g, 1 / 60)
  }
  fire(297)
  fire(297)
  expect(g.shots).toHaveLength(1)
  expect(g.targets[1].hp).toBe(2)
  advanceTime()
  expect(g.targets[1].hp).toBe(1)
  fire(297)
  advanceTime()
  expect(g.score).toBe(1)
  input(g, 464, 237, 'up')
  advanceTime()
  expect(g.lives).toBe(2)
})
test('fullscreen engine produces audio and mutes independently', async ({ page }) => {
  await page.addInitScript(() => {
    const connect = AudioNode.prototype.connect
    AudioNode.prototype.connect = function (target, ...args) {
      if (target === this.context.destination && this instanceof GainNode) {
        window.signal = this.context.createAnalyser()
        connect.call(this, window.signal)
      }
      return connect.call(this, target, ...args)
    }
  })
  await page.goto('/#race')
  await page.getByLabel('Expand race').click()
  await page.locator('.pg-readout button').first().click()
  const volume = () =>
    page.evaluate(() => {
      if (!window.signal) return -1
      const data = new Float32Array(window.signal.fftSize)
      window.signal.getFloatTimeDomainData(data)
      return Math.max(...data)
    })
  await expect.poll(volume).toBeGreaterThan(0.001)
  await page.getByLabel('Mute game sounds').click()
  await expect.poll(volume).toBe(0)
  await page.getByLabel('Enable game sounds').click()
  await expect.poll(volume).toBeGreaterThan(0.001)
})

test('landscape driving allows a steering slide while the second thumb holds boost', async ({ browser }) => {
  const page = await browser.newPage({
    viewport: { width: 800, height: 368 },
    isMobile: true,
    hasTouch: true,
    reducedMotion: 'reduce',
  })
  await page.goto('/#race')
  await page.getByLabel('Expand race').tap()
  await page.locator('.pg-readout button').tap()
  await expect
    .poll(() => page.locator('.race-wide canvas').boundingBox())
    .toEqual({
      x: 0,
      y: 0,
      width: 800,
      height: 368,
    })
  const left = page.getByLabel('Steer left'),
    right = page.getByLabel('Steer right'),
    boost = page.getByRole('button', { name: 'Boost' })
  const point = async (el, id) => {
    const { x, y, width, height } = await el.boundingBox()
    expect(width).toBeGreaterThanOrEqual(44)
    expect(height).toBeGreaterThanOrEqual(44)
    return { x: x + width / 2, y: y + height / 2, id }
  }
  const l = await point(left, 1),
    r = await point(right, 1),
    gas = await point(boost, 2)
  expect(l.x).toBeLessThan(r.x)
  expect(l.y).toBeCloseTo(r.y, 1)
  expect(l.y).toBeCloseTo(gas.y, 1)
  const cdp = await page.context().newCDPSession(page)
  const touch = (type, ...touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints })
  await touch('touchStart', l)
  await touch('touchStart', l, gas)
  await expect(left).toHaveAttribute('data-held', '')
  await expect(boost).toHaveAttribute('data-held', '')
  await touch('touchMove', r, gas)
  await expect(right).toHaveAttribute('data-held', '')
  await expect(left).not.toHaveAttribute('data-held', '')
  await expect(boost).toHaveAttribute('data-held', '')
  await touch('touchEnd')
  await expect(page.locator('.race-wide [data-held]')).toHaveCount(0)
  await page.close()
})
test('project progress is bounded even during elastic scrolling', async ({ page }) => {
  await page.setViewportSize({ width: 368, height: 690 })
  await page.goto('/#lily')
  await page.getByText('LLMDEX', { exact: true }).click()
  const sizes = await page.locator('.am-file-body').evaluate((el) => {
    const bar = el.parentNode.querySelector('.am-file-bar')
    return [-0.12, 0.5, 1.22].map((ratio) => {
      Object.defineProperty(el, 'scrollTop', {
        configurable: true,
        value: ratio * (el.scrollHeight - el.clientHeight),
      })
      el.dispatchEvent(new Event('scroll'))
      delete el.scrollTop
      return getComputedStyle(bar).backgroundSize.split(',')[0]
    })
  })
  expect(sizes).toEqual(['0% 2px', '50% 2px', '100% 2px'])
})
test('the spinning compass keeps all six numerals on opaque faces', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.setViewportSize({ width: 368, height: 690 })
  await page.goto('/#voyage')
  const dial = page.locator('.w-instrument')
  await dial.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
  const initial = await dial.locator('.w-drag').getAttribute('aria-valuenow')
  await page.locator('.w-drag').click()
  await page.waitForTimeout(450)
  expect(await dial.locator('[aria-pressed=true]').count()).toBe(0)
  expect(await dial.locator('.w-drag').getAttribute('aria-valuenow')).toBe(initial)
  const faces = await dial.locator('.w-bearings button').evaluateAll((buttons) =>
    buttons.map((b) => {
      const s = getComputedStyle(b)
      return [b.textContent, s.transitionDuration, s.backgroundColor]
    }),
  )
  expect(faces.map((f) => f[0])).toEqual(['01', '02', '03', '04', '05', '06'])
  for (const [, duration, color] of faces) {
    expect(duration).toBe('0s')
    expect(color).toMatch(/^rgb\(/)
  }
  await expect(dial.locator('[aria-pressed=true]')).toHaveCount(1)
  const landed = Number(await dial.locator('.w-drag').getAttribute('aria-valuenow'))
  expect(landed).not.toBe(Number(initial))
  expect(Number(await dial.locator('[aria-pressed=true]').textContent())).toBe(landed)
  const angle = await dial.locator('.w-needle').evaluate((el) => {
    const m = new DOMMatrix(getComputedStyle(el).transform)
    return (360 + Math.round((Math.atan2(m.b, m.a) * 180) / Math.PI)) % 360
  })
  expect(angle).toBe((landed - 1) * 60)
})

test('landscape Race fills the screen without a native fullscreen API', async ({ browser }) => {
  const page = await browser.newPage({
    viewport: { width: 844, height: 390 },
    isMobile: true,
    hasTouch: true,
    reducedMotion: 'no-preference',
  })
  await page.addInitScript(() => {
    Element.prototype.requestFullscreen = undefined
  })
  await page.goto('/#race')
  await page.locator('.pg-readout button').tap()
  for (const size of [
    { width: 844, height: 390 },
    { width: 667, height: 375 },
  ]) {
    await page.setViewportSize(size)
    const canvas = page.locator('.race-wide canvas')
    await expect.poll(() => canvas.boundingBox()).toEqual({ x: 0, y: 0, ...size })
    await expect
      .poll(() => canvas.evaluate((el) => el.width / el.height))
      .toBeCloseTo(size.width / size.height, 2)
    for (const name of ['Steer left', 'Steer right', 'Brake', 'Boost', 'Exit large race']) {
      await expect(page.getByRole('button', { name, exact: true })).toBeInViewport({ ratio: 1 })
    }
  }
  await page.getByLabel('Exit large race').tap()
  await expect(page.locator('.race-wide')).toHaveCount(0)
  await page.close()
})

test('phone toolbar changes keep the default sections in place mid-scroll', async ({ browser }) => {
  const page = await browser.newPage({
    viewport: { width: 390, height: 660 },
    isMobile: true,
    hasTouch: true,
    reducedMotion: 'no-preference',
  })
  await page.addInitScript(() => sessionStorage.setItem('am-visited', '1'))
  await page.goto('/')
  await page.locator('#projects').waitFor()
  await page.evaluate(async () => {
    await document.fonts.ready
    document.getElementById('projects').scrollIntoView({ behavior: 'instant' })
  })
  const positions = () =>
    page.evaluate(async () => {
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
      return [
        scrollY,
        ...Array.from(document.querySelectorAll('.am-exhibit'), (el) =>
          Math.round(el.getBoundingClientRect().top),
        ),
      ]
    })
  const initial = await positions()
  for (const height of [685, 701, 780, 660]) {
    await page.setViewportSize({ width: 390, height })
    expect(await positions()).toEqual(initial)
  }
  await page.close()
})
