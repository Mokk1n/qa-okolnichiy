import { defineConfig, devices } from '@playwright/test';
import { VERSIONS, VersionName } from './toolshop.config';
import type { ToolshopOptions } from './support/fixtures';

// In the pipeline the suite runs on the own copy of Toolshop that the job starts on the runner:
// BASE_URL is the address of its UI (http://localhost:4200), API_URL - of its API (http://localhost:8091).
// Without these variables the public addresses of the version from toolshop.config.ts are used.
const project = (name: VersionName) => ({
  name,
  use: {
    ...devices['Desktop Chrome'],
    baseURL: process.env.BASE_URL || VERSIONS[name].ui,
    apiURL: process.env.API_URL || VERSIONS[name].api,
  },
});

export default defineConfig<ToolshopOptions>({
  testDir: './tests',
  fullyParallel: false,
  workers: 1,
  // No retry after a failure, also with CI=true: a retry would hide an unstable test.
  retries: 0,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  reporter: 'list',
  use: {
    viewport: { width: 1280, height: 900 },
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
  },
  projects: [project('v5'), project('with-bugs')],
});
