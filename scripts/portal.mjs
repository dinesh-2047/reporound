import { chromium } from 'playwright'
import assert from 'node:assert/strict'

const base = process.env.BASE_URL || 'http://127.0.0.1:3000'
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH })
const page = await browser.newPage({ viewport: { width: 1440, height: 1050 } })
const errors = []
page.on('pageerror', (e) => errors.push(e.message))
page.on('response', (r) => {
  if (r.status() >= 400 && r.request().resourceType() === 'image') errors.push(r.url())
})
page.setDefaultTimeout(15000)
try {
  await page.goto(base)
  await page.waitForSelector('.entry')
  await page.waitForLoadState('networkidle')
  const urls = await page.locator('.entryTitle a').evaluateAll((links) => links.map((l) => l.href))
  const practice = ['issue-comments', 'movie-alerts', 'wallet-schedule']
  const search = page.getByLabel('Search challenges')
  await search.fill('Amazon')
  const matches = await page
    .locator('.entryTitle a')
    .evaluateAll((links) => links.map((link) => link.pathname.split('/').pop()).sort())
  assert.deepEqual(matches, practice)
  await search.clear()
  const mark = page.locator('.cover h1 svg')
  await page.getByLabel('Open interactive demo').press('Enter')
  await page.waitForSelector('.demo')
  assert(await page.locator('#demo').evaluate((el) => el === document.activeElement))
  await page.emulateMedia({ reducedMotion: 'reduce' })
  assert.equal(await mark.evaluate((el) => getComputedStyle(el).animationName), 'none')
  await page.getByTitle('Bookmark', { exact: true }).first().click()
  await page.waitForSelector('.book[aria-pressed="true"]')
  const saved = page.getByLabel('Show saved challenges')
  await saved.click()
  assert.equal(await page.locator('.entry').count(), 1)
  await saved.click()
  await page.getByLabel('Difficulty').selectOption('Easy')
  assert.equal(await page.locator('.entry').count(), 2)
  await page.getByLabel('Search challenges').fill('cart')
  assert.equal(await page.locator('.entry').count(), 1)
  await page.getByTitle('Clear search').click()
  await page.getByLabel('Difficulty').selectOption('All')
  for (const width of [320, 360, 390, 768, 1024, 1031, 1280, 1440]) {
    await page.setViewportSize({ width, height: 900 })
    const sticky = await page.locator('.siteHeader').evaluate((header) => {
      window.scrollTo({ top: 0, behavior: 'instant' })
      const start = header.getBoundingClientRect()
      window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' })
      const end = header.getBoundingClientRect()
      const contents = header.querySelector('.navbar')
      return (
        window.scrollY > 0 &&
        start.top > 0 &&
        start.top === end.top &&
        end.left >= 10 &&
        Math.abs(end.left - (window.innerWidth - end.right)) < 1 &&
        contents.scrollWidth <= contents.clientWidth &&
        header.contains(document.elementFromPoint(innerWidth / 2, end.top + end.height / 2))
      )
    })
    assert(sticky, 'Sticky navbar at ' + width)
    assert(
      await page.evaluate(
        () =>
          [...document.querySelectorAll('.navbar a,.navbar button')].every((el) => {
            const bounds = el.getBoundingClientRect()
            return bounds.left >= 0 && bounds.right <= innerWidth
          }) &&
          [...document.querySelectorAll('.actions, .entry, .copy')].every(
            (el) => el.scrollWidth <= el.clientWidth + 2,
          ),
      ),
      String(width),
    )
  }
  await page.setViewportSize({ width: 390, height: 844 })
  await page.getByTitle('Menu').click()
  const dropdown = page.locator('.compactNav')
  await dropdown.waitFor()
  await page.mouse.click(5, 450)
  await dropdown.waitFor({ state: 'hidden' })
  await page.getByTitle('Menu').click()
  await page.keyboard.press('Escape')
  assert.equal(await page.getByTitle('Menu').getAttribute('aria-expanded'), 'false')
  await page.getByTitle('Switch color theme').click()
  await page.getByText('View all challenges').click()
  await page.waitForSelector('.library .tile')
  assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), 'dark')
  await page.getByTitle('Table view').click()
  await page.waitForSelector('.listview')
  const librarySearch = page.getByLabel('Search', { exact: true })
  await librarySearch.fill('Amazon')
  await page.waitForFunction((n) => document.querySelectorAll('.tile').length === n, practice.length)
  await librarySearch.fill('Shipping')
  await page.waitForFunction(() => document.querySelectorAll('.tile').length === 1)
  await page.getByText('Shipping Rate Bug', { exact: true }).click()
  await page.getByText('Start practice', { exact: true }).waitFor()
  for (const url of urls) {
    await page.goto(url)
    await page.waitForSelector('.casePicker button')
    const buttons = page.locator('.casePicker button')
    assert.equal(await buttons.count(), 3)
    const inputs = new Set()
    for (const button of await buttons.all()) {
      await button.click()
      inputs.add(await page.locator('.caseBody pre').innerText())
      assert.equal(await page.locator('.caseBody code').count(), 2)
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    }
    assert.equal(inputs.size, 3)
  }
  assert.deepEqual(errors, [])
  console.log(`Portal navigation, Amazon search and examples for all ${urls.length} challenges passed.`)
} finally {
  await browser.close()
}
