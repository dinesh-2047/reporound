import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH })
const page = await browser.newPage({ viewport: { width: 1440, height: 960 }, reducedMotion: 'reduce' })
page.setDefaultTimeout(25000)
const errors = []
page.on('pageerror', (e) => errors.push(e.message))
const base = process.env.BASE_URL || 'http://127.0.0.1:3000'
const shot = async (name) => {
  if (process.env.SHOTS) await page.screenshot({ path: process.env.SHOTS + '/' + name + '.png' })
}
const action = (name) => page.getByRole('button', { name, exact: true }).click()
const editor = page.locator('.monaco-editor .view-lines').first()
const input = page.locator('.caseDialog textarea[name=input]')
const output = page.locator('.caseDialog textarea[name=output]')
const name = page.locator('.caseDialog input[name=name]')
const replace = async (value) => {
  await editor.click()
  await page.keyboard.press('Control+a')
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.evaluate((text) => navigator.clipboard.writeText(text), value)
  await page.keyboard.press('Control+v')
}
try {
  await page.goto(base + '/challenges/shipping-rates')
  await action('Start practice')
  await editor.waitFor()
  await page.getByTitle('Files', { exact: true }).click()
  await page.locator('.tree').getByText('test-cases.json').click()
  await editor
    .getByText(/First.*500/)
    .first()
    .waitFor()
  await page.locator('.tab').getByText('shipping.js').click()
  await action('Test results')
  await action('Add case')
  await name.fill('One extra block')
  await input.fill('m.shipping(750)')
  await output.fill('invalid')
  await action('Save case')
  await page.locator('.caseDialog [role=alert]').waitFor()
  await output.fill('650')
  await shot('Add-Case')
  await action('Save case')
  await page.locator('.practiceRow').getByText('One extra block').waitFor()
  await page.getByTitle('Run tests').click()
  await page
    .locator('.practiceChecks')
    .getByText(/1 \/ 1 passed/)
    .waitFor()
  await page.getByTitle('Open test-cases.json').click()
  await editor.click()
  await page.keyboard.press('Control+End')
  await editor
    .getByText(/One.*extra/)
    .first()
    .waitFor()
  await page.waitForTimeout(2700)
  await shot('JSON-Cases')
  await page.locator('.caseTools button').filter({ hasText: 'Graded' }).click()
  await page.getByText('8 / 16 passed', { exact: true }).waitFor()
  await page.locator('.checks summary').first().click()
  await action('Copy to custom')
  assert.equal(await input.inputValue(), 'm.shipping(500)')
  await name.fill('Half kilo')
  await action('Save case')
  await page.locator('.practiceRow').getByText('Half kilo').waitFor()
  await page.locator('.foot').getByText('Saved').waitFor()
  await page.reload()
  await editor.waitFor()
  await action('Test results')
  await page.locator('.caseTools button').filter({ hasText: 'Custom' }).click()
  await page.locator('.practiceRow').getByText('Half kilo').waitFor()
  console.log('Creating, duplicating and reloading cases passed')
  await page.getByTitle('Open test-cases.json').click()
  await replace('[{')
  await page.locator('.caseNotice[role=alert]').waitFor()
  assert(await page.getByRole('button', { name: 'Add case' }).isDisabled())
  const edited = [
    { name: 'First 500 g', input: 'm.shipping(500)', expected: 650 },
    { name: 'Wrong value', input: 'm.shipping(750)', expected: 50 },
    { name: 'Syntax error', input: 'm.shipping(', expected: 5 },
  ]
  await replace(JSON.stringify(edited, null, 2))
  await page.locator('.practiceRow').getByText('Wrong value').waitFor()
  await page.getByTitle('Run tests').click()
  await page
    .locator('.practiceChecks')
    .getByText(/1 \/ 3 passed/)
    .waitFor()
  assert.equal(await page.locator('.practiceRow').getByText('failed', { exact: true }).count(), 2)
  await page.locator('.caseTools button').filter({ hasText: 'Graded' }).click()
  await page.getByText('8 / 16 passed', { exact: true }).waitFor()
  await page.locator('.caseTools button').filter({ hasText: 'Custom' }).click()
  await page.getByTitle('Edit case').nth(1).click()
  await output.fill('650')
  await action('Save case')
  page.once('dialog', (d) => d.accept())
  await page.getByTitle('Delete case').last().click()
  assert.equal(await page.locator('.practiceRow').count(), 2)
  await page.getByTitle('Run tests').click()
  await page
    .locator('.practiceChecks')
    .getByText(/2 \/ 2 passed/)
    .waitFor()
  assert.deepEqual(errors, [])
  console.log('JSON edits, syntax errors, score isolation, editing and deletion passed')
} catch (e) {
  await shot('case-error')
  console.log(errors, (await page.locator('body').innerText()).slice(-1050))
  throw e
} finally {
  await browser.close()
}
