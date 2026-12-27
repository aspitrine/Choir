import { expect, type Locator, type Page } from '@playwright/test'

// SSR renders clickable-looking buttons before React attaches handlers; clicking
// then does nothing. Wait until the body content is owned by React.
export async function gotoHydrated(page: Page, url: string) {
  await page.goto(url)
  await waitForHydration(page)
}

export async function waitForHydration(page: Page) {
  await page.waitForFunction(() => {
    const el = document.querySelector('body button, body a, body input')
    return !!el && Object.keys(el).some((k) => k.startsWith('__reactFiber'))
  })
}

// The same button sits in the page header, or in the middle of an empty list.
export async function openCreateDialog(page: Page, name: string) {
  const dialog = page.getByRole('dialog', { name })
  await page.getByRole('button', { name, exact: true }).click()
  await expect(dialog).toBeVisible()
  return dialog
}

// Secondary actions live in a "Gérer" menu next to what they apply to.
export async function manage(page: Page, name: string, action: string) {
  await page.getByRole('button', { name: `Gérer ${name}`, exact: true }).click()
  await page.getByRole('menuitem', { name: action }).click()
}

export async function choose(page: Page, select: Locator, option: string) {
  await select.click()
  await page.getByRole('option', { name: option, exact: true }).click()
  await expect(select).toContainText(option)
}
