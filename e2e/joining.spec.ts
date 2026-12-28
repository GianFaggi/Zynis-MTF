import { expect, test, type Locator, type Page } from '@playwright/test'
import { Touch, card, center, deskCard, deskScale, seedDesk, storedData, zoomInIfFar } from './helpers.ts'

test.use({ locale: 'es-AR' })

// Joining Cards (#56). Every Card is on screen on a phone once the Dock flew to its Area.

const pasajes = card({
  id: 'pasajes',
  areaId: 'a1',
  title: 'Pasajes',
  items: [{ id: 'p1', text: 'Pedir los días', done: false, createdAt: 1, updatedAt: 1 }],
  position: { x: 180, y: 320 },
})
const auto = card({ id: 'auto', areaId: 'a1', title: 'Auto', position: { x: 440, y: 320 } })
const hotel = card({ id: 'hotel', areaId: 'a2', title: 'Hotel', position: { x: 1250, y: 320 } })
const valija = card({ id: 'valija', areaId: 'a2', title: 'Valija', position: { x: 1500, y: 320 } })
const loose = [pasajes, auto, hotel, valija]

const viaje = card({ id: 'viaje', areaId: 'a1', title: 'Viaje a Chile', clipColor: 'plum', position: { x: 440, y: 560 } })
const group = [{ ...pasajes, purposeId: 'viaje' }, auto, { ...hotel, purposeId: 'viaje' }, valija, viaje]

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const joiningBar = (page: Page) => page.getByRole('group', { name: 'Unir notas' })
const groupBar = (page: Page) => page.getByRole('group', { name: 'Viaje a Chile' })
const clip = (page: Page, id: string) => deskCard(page, id).locator('[data-clip]')

async function flyTo(page: Page, area: string) {
  await page.getByRole('navigation', { name: 'Áreas' }).getByRole('button', { name: area }).click()
  await page.waitForTimeout(700)
}

/** Opens the editor from the Card's title: in the near look its middle may be the clip. */
function openCard(page: Page, id: string) {
  return deskCard(page, id).click({ position: { x: 12, y: 12 } })
}

/** The Card in the near look, where its clip is a button: a phone is already there after `flyTo`. */
async function near(page: Page, id: string) {
  await zoomInIfFar(page, await center(deskCard(page, id)))
}

async function choose(page: Page, ...ids: string[]) {
  for (const id of ids) {
    await deskCard(page, id).click()
    await expect(deskCard(page, id)).toHaveAttribute('aria-checked', 'true')
  }
}

async function joinsOf(page: Page) {
  const { cards } = await storedData(page)
  return Object.fromEntries(cards.map((one) => [one.id, one.purposeId ?? null]))
}

/** The pairs of visible boxes that overlap by more than a pixel, once at rest: a toast rises into its place. */
async function overlaps(locators: Record<string, Locator>) {
  for (const locator of Object.values(locators)) {
    await locator.evaluate((element) => Promise.all(element.getAnimations().map((animation) => animation.finished)))
  }
  const boxes = await Promise.all(Object.entries(locators).map(async ([name, locator]) => ({ name, box: (await locator.boundingBox())! })))
  return boxes.flatMap((a, index) =>
    boxes
      .slice(index + 1)
      .filter(
        (b) =>
          Math.min(a.box.x + a.box.width, b.box.x + b.box.width) - Math.max(a.box.x, b.box.x) > 1 &&
          Math.min(a.box.y + a.box.height, b.box.y + b.box.height) - Math.max(a.box.y, b.box.y) > 1,
      )
      .map((b) => `${a.name} / ${b.name}`),
  )
}

test('joins Cards of two Areas under a new name, offline and with no request out, and keeps them after a reload', async ({ page, context, baseURL }) => {
  await seedDesk(page, { cards: loose })
  await context.setOffline(true)
  const requests: string[] = []
  page.on('request', (request) => {
    if (new URL(request.url()).origin !== new URL(baseURL!).origin) requests.push(request.url())
  })

  await button(page, 'Unir notas').click()
  await expect(joiningBar(page)).toContainText('Tocá las notas')
  await expect(button(page, 'Nueva tarjeta')).toHaveCount(0)
  await flyTo(page, 'Trabajo')
  await choose(page, 'pasajes')
  await flyTo(page, 'Vida')
  await expect(joiningBar(page)).toContainText('1 elegida')
  await choose(page, 'hotel')

  await button(page, 'Unir').click()
  const question = page.getByRole('dialog', { name: '¿Para qué van juntas?' })
  await expect(question.getByRole('button', { name: 'Unir' })).toBeDisabled()
  await question.getByRole('textbox').fill('Viaje a Chile')
  await page.keyboard.press('Enter')

  await expect(page.getByRole('status')).toHaveText('Van juntasViaje a Chile')
  await expect(joiningBar(page)).toBeHidden()
  await expect(groupBar(page)).toBeVisible()
  await expect(deskCard(page, 'hotel')).toHaveAttribute('data-group', 'in')
  await expect(deskCard(page, 'valija')).toHaveAttribute('data-group', 'dim')
  expect(requests).toEqual([])

  const saved = await storedData(page)
  const purpose = saved.cards.at(-1)!
  expect(purpose.title).toBe('Viaje a Chile')
  expect(await joinsOf(page)).toMatchObject({ pasajes: purpose.id, hotel: purpose.id, auto: null, valija: null })
  expect(saved.cards.slice(0, 4).map((one) => [one.areaId, one.position])).toEqual(loose.map((one) => [one.areaId, one.position]))

  await context.setOffline(false)
  await page.reload()
  await expect(clip(page, 'hotel')).toHaveText('Viaje a Chile')
  await expect(clip(page, purpose.id)).toHaveText('2 notas')
})

test("a tap on an Item's box chooses the Card and checks nothing", async ({ page }) => {
  await seedDesk(page, { cards: loose })
  await flyTo(page, 'Trabajo')
  await near(page, 'pasajes')
  await button(page, 'Unir notas').click()
  // By coordinates: the Card covers its own Items while joining.
  const box = await center(deskCard(page, 'pasajes').locator('li button').first())
  await page.mouse.click(box.x, box.y)

  await expect(deskCard(page, 'pasajes')).toHaveAttribute('aria-checked', 'true')
  const saved = await storedData(page)
  expect(saved.cards[0].items[0].done).toBe(false)
  expect(saved.events).toEqual([])
})

test('Cancelar and Esc leave joining with nothing written; Esc closes search first', async ({ page }) => {
  await seedDesk(page, { cards: loose })
  await flyTo(page, 'Trabajo')
  const before = await storedData(page)
  await button(page, 'Unir notas').click()
  await choose(page, 'pasajes', 'auto')
  await button(page, 'Cancelar').click()
  await expect(joiningBar(page)).toBeHidden()
  await expect(page.locator('[data-chosen]')).toHaveCount(0)

  await button(page, 'Unir notas').click()
  await choose(page, 'pasajes')
  await button(page, 'Buscar').click()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('searchbox')).toBeHidden()
  await expect(joiningBar(page)).toContainText('1 elegida')
  await page.keyboard.press('Escape')
  await expect(joiningBar(page)).toBeHidden()
  expect(await storedData(page)).toEqual(before)
})

test('the clip highlights the group, its bar flies to a Card in another Area, and the bar closes it', async ({ page }) => {
  await seedDesk(page, { cards: group })
  await flyTo(page, 'Trabajo')
  await near(page, 'pasajes')
  await clip(page, 'pasajes').click()

  await expect(page.getByRole('dialog')).toBeHidden()
  for (const id of ['viaje', 'pasajes', 'hotel']) await expect(deskCard(page, id)).toHaveAttribute('data-group', 'in')
  for (const id of ['auto', 'valija']) await expect(deskCard(page, id)).toHaveAttribute('data-group', 'dim')

  await groupBar(page).getByRole('button', { name: 'Hotel' }).click()
  await page.waitForTimeout(700)
  await expect(deskCard(page, 'hotel')).toBeInViewport({ ratio: 1 })
  await expect(groupBar(page)).toBeVisible()

  await button(page, 'Dejar de ver las notas juntas').click()
  await expect(groupBar(page)).toBeHidden()
  await expect(page.locator('[data-group]')).toHaveCount(0)
})

test('Quitar in the editor leaves one Card loose; deleting the Purpose leaves them all, where they were', async ({ page }) => {
  await seedDesk(page, { cards: group })
  await flyTo(page, 'Vida')
  await openCard(page, 'hotel')
  await button(page, 'Quitar').click()
  await page.keyboard.press('Escape')
  await expect(clip(page, 'hotel')).toHaveCount(0)
  await expect(clip(page, 'viaje')).toHaveText('1 nota')

  await flyTo(page, 'Trabajo')
  await openCard(page, 'viaje')
  await button(page, 'Borrar').click()
  await button(page, '¿Borrar? Tocá otra vez').click()
  await expect(deskCard(page, 'viaje')).toHaveCount(0)
  await expect(page.locator('[data-clip]')).toHaveCount(0)
  const { cards } = await storedData(page)
  expect(cards.map((one) => [one.id, one.areaId, one.position])).toEqual(loose.map((one) => [one.id, one.areaId, one.position]))
})

for (const width of [320, 360]) {
  test(`at ${width} px no floating control overlaps another, joining or with a group`, async ({ page }) => {
    await page.setViewportSize({ width, height: 640 })
    await seedDesk(page, { cards: group })
    const always = {
      wordmark: page.getByRole('heading', { level: 1 }),
      tools: button(page, 'Buscar').locator('..'),
      dock: page.getByRole('navigation', { name: 'Áreas' }),
      toast: page.getByRole('status').locator('p'),
    }

    await flyTo(page, 'Trabajo')
    await button(page, 'Unir notas').click()
    await choose(page, 'pasajes')
    await deskCard(page, 'viaje').click({ position: { x: 12, y: 12 } })
    await button(page, 'Unir').click()
    await expect(always.toast).toHaveText('Ya van juntas')
    expect(await overlaps({ ...always, bar: joiningBar(page) })).toEqual([])

    // Joining one more shows the group, with its own toast.
    await deskCard(page, 'auto').click({ position: { x: 12, y: 12 } })
    await button(page, 'Unir').click()
    await expect(always.toast).toContainText('Van juntas')
    expect(await overlaps({ ...always, bar: groupBar(page), newCard: button(page, 'Nueva tarjeta') })).toEqual([])
  })
}

test.describe('desktop', () => {
  test.skip(({ isMobile }) => isMobile, 'mouse')

  test('dragging from a Card while joining pans the Desk and chooses nothing', async ({ page }) => {
    await seedDesk(page, { cards: loose })
    await button(page, 'Unir notas').click()
    const before = await center(deskCard(page, 'pasajes'))
    await page.mouse.move(before.x, before.y)
    await page.mouse.down()
    await page.mouse.move(before.x + 120, before.y + 60, { steps: 10 })
    await expect(deskCard(page, 'pasajes')).not.toHaveAttribute('data-lifted')
    await page.mouse.up()

    // The pan starts from where the press stopped being a tap, so the first step (12, 6) is not part of it.
    const after = await center(deskCard(page, 'pasajes'))
    expect(after.x - before.x).toBeCloseTo(108, 0)
    expect(after.y - before.y).toBeCloseTo(54, 0)
    await expect(deskCard(page, 'pasajes')).toHaveAttribute('aria-checked', 'false')
    expect((await storedData(page)).cards).toEqual(loose)
  })

  test('chooses with the keyboard', async ({ page }) => {
    await seedDesk(page, { cards: loose })
    await button(page, 'Unir notas').click()
    await deskCard(page, 'auto').focus()
    await page.keyboard.press('Enter')
    await expect(page.getByRole('checkbox', { name: 'Auto' })).toBeChecked()
    await page.keyboard.press(' ')
    await expect(page.getByRole('checkbox', { name: 'Auto' })).not.toBeChecked()
    await expect(page.getByRole('dialog')).toBeHidden()
  })
})

test.describe('phone', () => {
  test.skip(({ isMobile }) => !isMobile, 'touch')

  test('press and hold, then drag, pans while joining; a pinch keeps the chosen Cards', async ({ page }) => {
    await seedDesk(page, { cards: loose })
    await flyTo(page, 'Trabajo')
    await button(page, 'Unir notas').click()
    const touch = await Touch.on(page)
    const from = await center(deskCard(page, 'pasajes'))
    await touch.drag(from, { x: from.x + 40, y: from.y + 150 }, { holdMs: 450 })
    const after = await center(deskCard(page, 'pasajes'))
    expect(after.y).toBeGreaterThan(from.y + 100)
    await expect(deskCard(page, 'pasajes')).toHaveAttribute('aria-checked', 'false')

    await flyTo(page, 'Trabajo')
    await choose(page, 'pasajes', 'auto')
    const scale = await deskScale(page)
    await touch.pinch({ x: 200, y: 450 }, 300, 100)
    expect(await deskScale(page)).toBeLessThan(scale)
    await expect(page.locator('[data-chosen]')).toHaveCount(2)
    await expect(joiningBar(page)).toContainText('2 elegidas')
    expect((await storedData(page)).cards).toEqual(loose)
  })
})
