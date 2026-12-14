import { expect, test } from '@playwright/test'
import { newLogin, PASSWORD, t } from './helpers'

test('sign up from the landing page, log out, log back in; a wrong password is refused', async ({ page }) => {
  const login = newLogin()
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1, name: t('lpHead') })).toBeVisible()
  await page.getByRole('link', { name: t('signupTab') }).first().click()
  await expect(page.getByRole('tab', { name: t('signupTab') })).toHaveAttribute('aria-selected', 'true')
  await page.locator('#auth-signup-company_name').fill('Gʻalla Savdo')
  await page.locator('#auth-signup-name').fill('Ali Valiyev')
  await page.locator('#auth-signup-login').fill(login)
  await page.locator('#auth-signup-password').fill(PASSWORD)
  await page.getByRole('button', { name: t('submitSignup') }).click()
  // inside: the dock's user button carries the person's initials
  await expect(page.getByRole('button', { name: /Ali Valiyev/ })).toBeVisible()

  await page.getByRole('button', { name: /Ali Valiyev/ }).click()
  await page.getByRole('menuitem', { name: t('logout') }).click()
  // this browser has logged in before, so the home address opens on the login, not the landing page
  await expect(page.getByRole('tab', { name: t('loginTab') })).toBeVisible()

  await page.locator('#auth-login-login').fill(login)
  await page.locator('#auth-login-password').fill('not-the-password')
  await page.getByRole('button', { name: t('submitLogin') }).click()
  await expect(page.getByText(t('wrong'))).toBeVisible()

  await page.locator('#auth-login-password').fill(PASSWORD)
  await page.getByRole('button', { name: t('submitLogin') }).click()
  await expect(page.getByRole('button', { name: /Ali Valiyev/ })).toBeVisible()
})
