import { test, expect } from '@playwright/test'

test('each medal keeps its metal through rotation', async ({ page }) => {
  await page.goto('/#lily')
  await page.locator('.am-latch').click()
  for (let i = 0; i < 6; i++) {
    const medal = page.locator('.am-medals button').nth(i)
    const metal = await medal.locator('.am-coin').getAttribute('data-metal')
    expect(metal).toBe(['silver', 'gold', 'bronze'][i % 3])
    await medal.click()
    await page.locator('.am-spin').click()
    await expect(page.locator('.am-spin .am-coin')).toHaveAttribute('data-metal', metal)
    await page.keyboard.press('Escape')
  }
})

for (const theme of ['mumbai', 'impasto'])
  test(theme + ' loads distinct artwork for each stop', async ({ page }) => {
    await page.goto('/#' + theme)
    const paths = new Set()
    for (const [id, count] of Object.entries({
      skills: 6,
      experience: 3,
      projects: 8,
      education: 1,
      awards: 2,
      credentials: 6,
      interests: 1,
    })) {
      const section = page.locator('#' + id)
      const art = section.locator(theme === 'impasto' ? '.w-art img' : 'img.w-art')
      await section.scrollIntoViewIfNeeded()
      for (let i = 0; i < count; i++) {
        if (i) await section.locator('.w-turn:visible button').last().click()
        await expect(art).toHaveAttribute('src', '/worlds/' + theme + '-' + id + '-' + i + '.webp')
        await art.scrollIntoViewIfNeeded()
        await art.evaluate((img) => img.decode())
        paths.add(await art.getAttribute('src'))
      }
    }
    expect(paths.size).toBe(27)
  })

test('compass changes the heading and the selected skill together', async ({ page }) => {
  await page.goto('/#voyage')
  const dial = page.getByRole('slider', { name: 'Skill compass' })
  await dial.press('ArrowRight')
  await expect(dial).toHaveAttribute('aria-valuenow', '2')
  await expect(page.locator('#skills h3')).toHaveText('Warehousing & SQL')
  await expect(page.locator('.w-heading-strip')).toContainText('060°')
})

test('Arcade pocket console expands, plays and closes on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/#arcade')
  await page.getByLabel('Expand game').click()
  const dialog = page.locator('dialog.pg-expanded')
  await expect(dialog).toBeVisible()
  await dialog.locator('.pg-boot').click()
  await expect(dialog.locator('.pg-boot')).toHaveCount(0)
  await dialog.getByLabel('Fire').click()
  await dialog.getByLabel('Close game').click()
  await expect(dialog).toBeHidden()
})

test('F1 interactive stops and reaction timing', async ({ page }) => {
  await page.goto('/#race')
  const stop = page.locator('.pg-track [role=button]').nth(1)
  await stop.press('Enter')
  await expect(page.locator('#experience .pg-detail')).toContainText('Apprentice')
  const box = page.locator('.pg-lights')
  await box.getByText('Start test').click()
  await box.getByText('Launch').click()
  await expect(box.getByRole('status')).toHaveText('Jump start')
})
