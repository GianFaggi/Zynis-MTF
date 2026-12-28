import { writeFileSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'
import { NEWS } from '../src/news/entries.ts'
import { AREAS, Touch, card, center, deskCard, emptyPaper, importBackup, openApp, overlaps, seedDesk, storedData, waitForDesk } from './helpers.ts'

test.use({ locale: 'es-AR' })

// "Lo nuevo en MTF" (#58). The texts come from the list itself, so new News needs no change here.

const newestFirst = [...NEWS].reverse()
const forEveryone = newestFirst.filter((entry) => !entry.needsAccount).map((entry) => entry.text.es)
const withAccount = newestFirst.map((entry) => entry.text.es)

const notice = (page: Page) => page.getByRole('region', { name: 'Lo nuevo en MTF' })
const messages = (page: Page) => notice(page).getByRole('listitem')
const gotIt = (page: Page) => notice(page).getByRole('button', { name: 'Entendido' })
const newsSeen = (page: Page) => page.evaluate(() => localStorage.getItem('mtf_news_seen'))

/** Low enough on the Desk to be clear of the notice in the first view, on both projects. */
const note = card({ id: 'note', title: 'Notas', position: { x: 200, y: 760 } })

/** A device with a session from the first load, whose API cannot be reached. */
async function signIn(page: Page) {
  await page.route('https://api.mtf.zynis.com.ar/**', (route) => route.abort())
  await page.addInitScript(() => localStorage.setItem('mtf_session', JSON.stringify({ refreshToken: 'rt-1', email: 'ana@example.com' })))
}

test('a device in use sees the News; "Entendido" closes it for good', async ({ page }) => {
  await openApp(page, { news: true })
  await expect(messages(page)).toHaveText(forEveryone)

  await gotIt(page).click()
  await expect(notice(page)).toBeHidden()
  await page.reload()
  await waitForDesk(page)
  await expect(notice(page)).toBeHidden()
})

test('left open, it returns on the next launch', async ({ page }) => {
  await openApp(page, { news: true })
  await expect(notice(page)).toBeVisible()
  await page.reload()
  await waitForDesk(page)
  await expect(messages(page)).toHaveText(forEveryone)
})

test('a new device gets the Welcome Card and no notice, also after a reload', async ({ page }) => {
  await openApp(page, { welcome: true, news: true })
  expect((await storedData(page)).cards.map((one) => one.title)).toEqual(['¡Hola! Esto es MTF'])
  await expect(notice(page)).toBeHidden()

  await page.reload()
  await waitForDesk(page)
  await expect(notice(page)).toBeHidden()
})

test('with a session it also tells the Account News', async ({ page }) => {
  await signIn(page)
  await openApp(page, { news: true })
  await expect(messages(page)).toHaveText(withAccount)
})

test('works offline and sends no request', async ({ page, context, baseURL }) => {
  const foreign: string[] = []
  page.on('request', (request) => {
    if (new URL(request.url()).origin !== new URL(baseURL!).origin) foreign.push(request.url())
  })
  await openApp(page, { news: true })
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null)
  await context.setOffline(true)
  await page.reload()
  await waitForDesk(page)

  await gotIt(page).click()
  await page.reload()
  await waitForDesk(page)
  await expect(notice(page)).toBeHidden()
  expect(foreign).toEqual([])
})

test('Settings keeps the News, and an Import leaves what was seen as it was', async ({ page }, testInfo) => {
  await openApp(page, { news: true })
  await gotIt(page).click()
  const seen = await newsSeen(page)

  await page.getByRole('button', { name: 'Ajustes' }).click()
  await expect(page.getByRole('dialog', { name: 'Ajustes' }).getByText(forEveryone[0])).toBeVisible()
  await page.keyboard.press('Escape')

  const path = testInfo.outputPath('mtf-backup.json')
  const data = { schemaVersion: 1, areas: AREAS, cards: [note], events: [] }
  writeFileSync(path, JSON.stringify({ format: 'mtf-backup', exportedAt: new Date().toISOString(), data }))
  await importBackup(page, path)
  expect(await newsSeen(page)).toBe(seen)
  await page.reload()
  await waitForDesk(page)
  await expect(deskCard(page, 'note')).toBeAttached()
  await expect(notice(page)).toBeHidden()
})

test('the Desk pans and takes a new Card with the notice showing', async ({ page }) => {
  await seedDesk(page, { cards: [note] }, { news: true })
  const before = await center(deskCard(page, 'note'))
  const paper = await emptyPaper(page)
  await page.mouse.move(paper.x, paper.y)
  await page.mouse.down()
  await page.mouse.move(paper.x + 60, paper.y - 40, { steps: 10 })
  await page.mouse.up()
  expect((await center(deskCard(page, 'note'))).x).toBeGreaterThan(before.x + 30)

  await page.getByRole('button', { name: 'Nueva tarjeta' }).click()
  await page.keyboard.type('Una nota')
  await page.keyboard.press('Escape')
  expect((await storedData(page)).cards.map((one) => one.title)).toContain('Una nota')
  await expect(notice(page)).toBeVisible()
})

test('drags a Card with the notice showing', async ({ page, isMobile }) => {
  await seedDesk(page, { cards: [note] }, { news: true })
  const from = await center(deskCard(page, 'note'))
  const to = { x: from.x + 60, y: from.y + 50 }
  if (isMobile) {
    const touch = await Touch.on(page)
    await touch.drag(from, to, { holdMs: 450 })
  } else {
    await page.mouse.move(from.x, from.y)
    await page.mouse.down()
    await page.mouse.move(to.x, to.y, { steps: 10 })
    await page.mouse.up()
  }
  await expect.poll(async () => (await storedData(page)).cards[0].position.x).toBeGreaterThan(note.position.x)
  await expect(notice(page)).toBeVisible()
})

for (const width of [320, 360]) {
  test(`at ${width} px it overlaps no floating control nor a toast`, async ({ page }) => {
    await page.setViewportSize({ width, height: 640 })
    await signIn(page)
    await openApp(page, { news: true })
    const newCard = page.getByRole('button', { name: 'Nueva tarjeta' })
    await newCard.click()
    await page.keyboard.type('Lista')
    await page.getByRole('button', { name: 'Llevar al frasco' }).click()
    const toast = page.getByRole('status').locator('p')
    await expect(toast).toContainText('¡Al frasco!')

    const controls = {
      notice: notice(page),
      wordmark: page.getByRole('heading', { level: 1 }),
      tools: page.getByRole('button', { name: 'Buscar' }).locator('..'),
      dock: page.getByRole('navigation', { name: 'Áreas' }),
      newCard,
      toast,
    }
    expect(await overlaps(controls)).toEqual([])
    const box = (await notice(page).boundingBox())!
    expect(box.x + box.width).toBeLessThanOrEqual(width)
  })
}

test('on a phone held sideways the News scrolls and "Entendido" stays visible', async ({ page }) => {
  await page.setViewportSize({ width: 568, height: 320 })
  await signIn(page)
  await openApp(page, { news: true })
  await expect(gotIt(page)).toBeInViewport({ ratio: 1 })
  const list = notice(page).getByRole('list').locator('..')
  expect(await list.evaluate((element) => element.scrollHeight > element.clientHeight)).toBe(true)

  await messages(page).last().scrollIntoViewIfNeeded()
  await expect(messages(page).last()).toBeInViewport()
  await expect(gotIt(page)).toBeInViewport({ ratio: 1 })
})
