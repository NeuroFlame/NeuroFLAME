import { Page } from '@playwright/test'

const createConsortium = async ({ name, description }, page: Page) => {
  // Go to consortium create page: "Create Consortium" on Home, or
  // "Create A New Consortium" on the consortium list.
  await page.getByRole('button', { name: /^create (a new )?consortium$/i }).click()

  // Enter consotium title and description
  await page.getByPlaceholder('Title').fill(name)
  await page.getByPlaceholder('Description').fill(description)

  await page.getByRole('button', { name: /create and use wizard/i }).click()
}

// Opens the consortium whose title is exactly `name`, if this user can see one.
// Returns false when none appears so a caller can create it.
const openConsortium = async (name: string, page: Page, timeout: number) => {
  await page.getByLabel('menu').click({ timeout })
  await page.getByRole('link', { name: 'Consortia', exact: true }).click({ timeout })
  await page.waitForURL(/#\/consortium\/list$/, { timeout })
  await page.getByLabel('Filter by Name').fill(name, { timeout })
  const title = page.getByRole('heading', { name, exact: true })
  if (!(await title.first().waitFor({ timeout }).then(() => true, () => false))) {
    return false
  }
  if (await title.count() !== 1) {
    throw new Error(`Expected one consortium titled "${name}", found ${await title.count()}`)
  }
  await title.click()
  await page.waitForURL(/\/consortium\/details\//, { timeout })
  return true
}

export default {
  create: createConsortium,
  open: openConsortium,
}
