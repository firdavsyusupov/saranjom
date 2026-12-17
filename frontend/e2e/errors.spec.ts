import { expect, test } from '@playwright/test'
import { T, type Key } from '../src/app/i18n'
import { signUp, t } from './helpers'

const jokes = (Object.keys(T) as Key[]).filter((k) => /^lost\d+$/.test(k)).map(t)

test('a wrong address: the not-found page, its carton speaks and goes into its place', async ({ page }) => {
  await page.goto('/bunday-sahifa-yoq')
  await expect(page.getByRole('heading', { level: 1, name: t('lostTitle') })).toBeVisible()
  // not the login, which would promise a page behind it
  await expect(page.getByRole('tab', { name: t('loginTab') })).toHaveCount(0)

  const said = async () => (await page.locator('.lost-bubble').innerText()).replace(/\s+/g, ' ').trim()
  const plain = jokes.map((j) => j.replace(/\s+/g, ' '))
  const first = await said()
  expect(plain).toContain(first)
  await page.getByRole('button', { name: t('lostMore') }).click()
  await expect.poll(said).not.toBe(first)
  expect(plain).toContain(await said())

  // by keyboard: the carton never holds still for a mouse
  await page.getByRole('button', { name: t('lostHint') }).focus()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { level: 1, name: t('lostPlaced') })).toBeVisible()
  await expect(page.getByRole('link', { name: t('goHome') })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { level: 1, name: t('lpHead') })).toBeVisible()
})

test('inside the app: unknown addresses and records, a lost connection and a page that breaks', async ({ page }) => {
  await signUp(page)
  const dock = page.getByRole('button', { name: /Ali Valiyev/ })
  await page.goto('/bunday-sahifa-yoq')
  await expect(page.getByRole('heading', { level: 1, name: t('lostTitle') })).toBeVisible()
  await expect(dock).toBeVisible()

  await page.goto('/orders/999999')
  await expect(page.getByRole('heading', { name: t('orderNotFound') })).toBeVisible()

  // no connection: said so, and the retry brings the list back
  await page.route('**/api/v1/customers?*', (r) => r.abort())
  await page.goto('/customers')
  await expect(page.getByRole('heading', { name: t('offline') })).toBeVisible()
  await page.unroute('**/api/v1/customers?*')
  await page.getByRole('button', { name: t('retry') }).click()
  await expect(page.getByRole('heading', { name: t('offline') })).toHaveCount(0)

  // an answer the page can't draw breaks it: our message, with the dock still there, and opening it again works
  await page.route('**/api/v1/dashboard', (r) => r.fulfill({ json: {} }))
  await page.goto('/')
  await expect(page.getByRole('heading', { name: t('crash') })).toBeVisible()
  await expect(dock).toBeVisible()
  await page.unroute('**/api/v1/dashboard')
  await page.getByRole('button', { name: t('reload') }).click()
  await expect(page.getByRole('heading', { name: t('crash') })).toHaveCount(0)
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
})
