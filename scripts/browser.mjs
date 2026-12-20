import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH })
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
page.on('requestfailed', (r) =>
  console.log('Unavailable', new URL(r.url()).hostname, r.failure()?.errorText),
)
page.on('pageerror', (e) => console.error('Page error', e.message))
page.on('console', (msg) => {
  if (msg.type() === 'error') console.warn(msg.text().slice(0, 280))
})
page.setDefaultTimeout(60000)
const base = process.env.BASE_URL || 'http://127.0.0.1:3000'
const shot = async (name) => {
  if (process.env.SHOTS) await page.screenshot({ path: process.env.SHOTS + '/' + name + '.png' })
}
try {
  await page.goto(base)
  await page.waitForSelector('.entry')
  await page.waitForTimeout(900)
  await shot('home')
  await page.getByText('Try demo', { exact: true }).click()
  await page.locator('.dtab button:enabled').click()
  await page.getByText(/5 passed/).waitFor()
  console.log('Demo checks OK')
  await page.goto(base + '/challenges/shopping-cart')
  await page.getByRole('checkbox').check()
  await page.getByText('Start practice', { exact: true }).click()
  await page.waitForSelector('.monaco-editor')
  assert(await page.evaluate(() => crossOriginIsolated))
  await page.waitForTimeout(1700)
  await shot('ide')
  console.log('Workspace:', await page.locator('.foot').innerText())
  await page.locator('.view-lines').first().click()
  await page.keyboard.press('Control+Home')
  await page.keyboard.insertText('// review\n')
  await page.waitForTimeout(1600)
  await page.reload()
  await page.waitForSelector('.monaco-editor')
  await page.getByText('// review', { exact: false }).first().waitFor()
  await page.getByTitle('Run tests').click()
  await page.getByText('5 / 14 passed').first().waitFor()
  await page.getByText('Your output', { exact: true }).waitFor()
  assert.deepEqual(await page.locator('.statement .caseBody code').allTextContents(), ['6', '4'])
  console.log('Reload, edits and tests OK')
  await page.getByText('Give me a hint', { exact: true }).click()
  await page
    .getByText(/Offline guide|Hint 1/)
    .first()
    .waitFor()
  await shot('mentor')
  await page.getByTitle('Submit assessment').click()
  await page.getByText('Confirm submission').click()
  await page.waitForURL(/results/)
  await page.getByText('Session replay').waitFor()
  await shot('report')
  console.log('Hint, submission and replay OK', page.url())
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto(base)
  await page.waitForSelector('.entry')
  await page.waitForTimeout(600)
  await shot('mobile')
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
} catch (e) {
  console.log((await page.locator('body').innerText()).slice(0, 1100))
  await shot('fail')
  throw e
} finally {
  await browser.close()
}
