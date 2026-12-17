import { defineConfig, devices } from '@playwright/test';
import { VERSIONS, VersionName } from './toolshop.config';
import type { ToolshopOptions } from './support/fixtures';
 
const project = (name: VersionName) => ({
  name,
  use: {
    ...devices['Desktop Chrome'],
    baseURL: VERSIONS[name].ui,
    apiURL: VERSIONS[name].api,
  },
});
 
export default defineConfig<ToolshopOptions>({
  testDir: './tests',
  fullyParallel: false,
  workers: 1,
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
