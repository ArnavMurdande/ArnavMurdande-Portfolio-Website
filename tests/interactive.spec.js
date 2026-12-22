import { expect, test } from '@playwright/test'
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
  }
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
