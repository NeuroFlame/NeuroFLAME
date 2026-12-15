import { defineConfig, devices } from '@playwright/test'

/**
 * See https://playwright.dev/docs/test-configuration.
 */

process.env.NODE_ENV = 'test'

export default defineConfig({
  testDir: './tests',
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: 1,
  reporter: 'html',
  use: {
    ...devices['Desktop Chrome'],
    channel: 'chromium',
  },
  projects: [
    {
      name: 'runFilter',
      testMatch: '**/runFilter/**/*.test.ts',
    },
    {
      name: 'auth-registration',
      testMatch: '**/auth/registration.test.ts',
      dependencies: ['runFilter'],
    },
    {
      name: 'auth-reset-password',
      testMatch: '**/auth/reset-password.test.ts',
      dependencies: ['auth-registration'],
    },
    {
      name: 'computation',
      testMatch: '**/computation/computation-srr-freesurfer.test.ts',
      dependencies: ['auth-reset-password'],
    },
    {
      name: 'computation-singularity',
      testMatch: '**/computation/computation-srr-freesurfer-singularity.test.ts',
      dependencies: ['computation'],
    },
    {
      name: 'admin',
      testMatch: '**/admin/**/*.test.ts',
    },
    // Targets production, so it exists only when explicitly requested and never
    // runs as part of a plain `playwright test` or CI.
    ...(process.env.NF_PROD_SMOKE === '1'
      ? [{ name: 'prod-smoke', testMatch: '**/prodSmoke/**/*.test.ts' }]
      : []),
  ],
})
