import fs from 'fs/promises'
import path from 'path'
import { expect, Page } from '@playwright/test'
import { EXIST_TIMEOUT, COMPUTATION_TIMEOUT } from './constants'

const SRR_FREESURFER_PARAMETER_FILE = path.resolve(
  'tests/data/freesurfer-parameters.json',
)
const SRR_FREESURFER_SITE1_DIR = path.resolve('tests/data/freesurfer-site1')

const goToRunResults = async (page: Page) => {
  const resultsButton = page.getByRole('button', { name: /results/i }).first()

  if (await resultsButton.isVisible({ timeout: COMPUTATION_TIMEOUT }).catch(() => false)) {
    await resultsButton.click()
    await page.waitForURL(/\/run\/results\//, { timeout: EXIST_TIMEOUT })
    return
  }

  await page.getByRole('button', { name: /details/i }).click({ timeout: COMPUTATION_TIMEOUT })
  await page.waitForURL(/\/run\/details\//, { timeout: EXIST_TIMEOUT })
  await page.getByRole('button', { name: /view run results/i }).click({
    timeout: COMPUTATION_TIMEOUT,
  })
  await page.waitForURL(/\/run\/results\//, { timeout: EXIST_TIMEOUT })
}

const expectRunResults = async (page: Page) => {
  await expect(
    page.getByRole('heading', { name: /run results:/i }),
  ).toBeVisible({ timeout: EXIST_TIMEOUT })
  await expect(
    page.getByRole('link', { name: /download results/i }),
  ).toBeVisible({ timeout: EXIST_TIMEOUT })
  await expect(page.getByText(/failed to fetch results/i)).toHaveCount(0)

  const resultFile = page.getByText('global_regression_result.json')
  if (await resultFile.first().isVisible({ timeout: EXIST_TIMEOUT / 3 }).catch(() => false)) {
    await expect(resultFile).toBeVisible()
    return
  }

  await expect(
    page.getByText(/no index\.html file in the output folder\.|viewing:/i),
  ).toBeVisible({ timeout: EXIST_TIMEOUT })
}

const selectComputation = async (
  { name },
  page: Page,
  { singularity = false }: { singularity?: boolean } = {},
) => {
  // Select a computation
  await page.getByRole('button', { name: /select a computation/i }).click()
  await page.getByTestId(name).click()

  if (singularity) {
    // The wizard waits until the edge client has pulled and converted the image.
    await page.getByRole('button', { name: 'Run Singularity Pull', exact: true }).click()
    await expect(page.getByText('Singularity Image Downloaded')).toBeVisible({
      timeout: COMPUTATION_TIMEOUT * 2,
    })
  }

  // Go to next step
  await page.getByRole('button', { name: /go to next step/i }).click()
  await page.waitForTimeout(500)

  // Go to next step
  await page.getByRole('button', { name: /go to next step/i }).click()
}

// Docker nodes are started by the host daemon, so CI gives them a host path.
// Pass dataDir when the node runs inside this container instead (Singularity).
const setDataForSRRFreesurfer = async (page: Page, dataDir?: string) => {
  // Set parameters
  const jsonData = await fs.readFile(SRR_FREESURFER_PARAMETER_FILE, 'utf8')
  const parameters = JSON.parse(jsonData)

  await page.getByRole('button', { name: /edit/i }).click()
  await page.getByTestId('parameters-textarea')
    .getByRole('textbox')
    .fill(JSON.stringify(parameters, null, 2), { timeout: EXIST_TIMEOUT })
  await page.getByRole('button', { name: /save/i }).click()

  // Go to next step
  await page.getByRole('button', { name: /go to next step/i }).click({ timeout: EXIST_TIMEOUT })

  // Select data
  await page.getByPlaceholder(/enter your data directory path/i).click({ timeout: EXIST_TIMEOUT })
  await page.getByPlaceholder(/enter your data directory path/i)
    .fill(dataDir ?? (process.env.CI === 'true'
      ? (process.env.CI_DATA_DIR ?? (() => { throw new Error('CI_DATA_DIR is not set') })())
      : SRR_FREESURFER_SITE1_DIR))
  await page.getByRole('button', { name: /save/i }).click()
}

const runComputation = async (page: Page) => {
  // Go to next step
  await page.getByRole('button', { name: /go to next step/i }).click()
  await page.waitForTimeout(500)

  // Go to next step
  await page.getByRole('button', { name: /go to next step/i }).click()

  const readyButton = page.getByRole('button', { name: /Set Yourself as "Ready"|You're Ready!/i })
  const hasWizardReadyButton = await readyButton
    .first()
    .isVisible({ timeout: EXIST_TIMEOUT / 6 })
    .catch(() => false)

  if (hasWizardReadyButton) {
    if (await page.getByRole('button', { name: /Set Yourself as "Ready"/i }).isVisible().catch(() => false)) {
      await page.getByRole('button', { name: /Set Yourself as "Ready"/i }).click()
    }
    await page.getByRole('button', { name: /view consortium details/i }).click()
  } else {
    await setActiveAndReady(page)
  }

  // Start run
  await page.getByRole('button', { name: /start run/i }).click()

  // Go to results page
  await goToRunResults(page)
  await expectRunResults(page)
}

const setActiveAndReady = async (page: Page) => {
  const activeToggle = page.getByRole('checkbox', { name: /^Active$/i })
  if (!(await activeToggle.isChecked({ timeout: EXIST_TIMEOUT }))) {
    await activeToggle.click()
  }

  const readyToggle = page.getByRole('checkbox', { name: /^Ready$/i })
  if (!(await readyToggle.isChecked({ timeout: EXIST_TIMEOUT }))) {
    await readyToggle.click()
  }
}

// Sets this client's data directory on the consortium details page. The field is
// local to the client profile, so it is saved only when it differs.
const setDataDirectory = async (page: Page, dataDir: string) => {
  const input = page.getByPlaceholder(/enter your data directory path/i)
  await input.click({ timeout: EXIST_TIMEOUT })
  await input.fill(dataDir)
  const save = page.getByRole('button', { name: /^save$/i })
  if (await save.isVisible().catch(() => false)) {
    await save.click()
  } else {
    await page.getByRole('button', { name: /^cancel$/i }).click()
  }
}

// Starts a run from the consortium details page and waits for that exact run.
// A reused consortium already shows its previous run's Results button, so the
// test waits for the latest-run card to show a new run ID before trusting it.
// (Start Run's own "Run Started" label is transient and can be lost when the
// details page re-renders on the run-started subscription.)
const runFromDetails = async (page: Page, runTimeout: number) => {
  const latestRun = page.getByText('Latest Run', { exact: true }).locator('..')
  const runIdText = latestRun.getByText(/^[0-9a-f]{24}$/)
  const previousRunId = await runIdText.textContent({ timeout: 2000 }).catch(() => null)

  await setActiveAndReady(page)
  await page.getByRole('button', { name: /^start run$/i }).click({ timeout: EXIST_TIMEOUT })

  if (previousRunId) {
    await expect(runIdText).not.toHaveText(previousRunId, { timeout: EXIST_TIMEOUT })
  } else {
    await expect(runIdText).toBeVisible({ timeout: EXIST_TIMEOUT })
  }
  const runId = (await runIdText.textContent())?.trim()
  if (!runId) throw new Error('The latest-run card did not show the new run ID')
  await expect(latestRun.getByText(/^(Complete|Error)$/)).toBeVisible({ timeout: runTimeout })
  await expect(latestRun.getByText('Complete', { exact: true }), `run ${runId} ended in Error`)
    .toBeVisible({ timeout: 1000 })

  await latestRun.getByRole('button', { name: /^results$/i }).click()
  await page.waitForURL(new RegExp(`/run/results/[^/]+/${runId}$`), { timeout: EXIST_TIMEOUT })
  await expectRunResults(page)
  return runId
}

export { SRR_FREESURFER_SITE1_DIR }

export default {
  select: selectComputation,
  setDataForSRRFreesurfer,
  setDataDirectory,
  run: runComputation,
  runFromDetails,
}
