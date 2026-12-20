import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH })
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  page.setDefaultTimeout(90000)
  const base = process.env.BASE_URL || 'http://127.0.0.1:3000'
  await page.goto(base + '/challenges/shopping-cart')
  await page.getByText('Start practice', { exact: true }).click()
  await page.waitForSelector('.xterm')
  await page.locator('.xterm-screen').click()
  await page.keyboard.type('ls')
  await page.keyboard.press('Enter')
  await page.waitForFunction(() =>
    document.querySelector('.xterm-rows')?.textContent.includes('package.json'),
  )
  await page.getByTitle('Run tests').click()
  await page.getByText('5 / 14 passed').first().waitFor()
  await page.getByTitle('Run project').first().click()
  await page.getByRole('button', { name: 'Send request' }).click()
  await page
    .getByText(/GET .*200/)
    .first()
    .waitFor()
  const body = await page.locator('.pane pre').filter({ hasText: 'cart.js' }).first().textContent()
  assert(body.includes('cart.js'))
  console.log('Real shell, node tests and HTTP response verified.')
} finally {
  await browser.close()
}
