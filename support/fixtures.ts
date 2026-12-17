import { test as base, expect } from '@playwright/test';
import { checkPreconditions, Preconditions } from './preconditions';
import { HeaderMenu } from '../pages/HeaderMenu';
import { HomePage } from '../pages/HomePage';
import { CategoryPage } from '../pages/CategoryPage';
 
export type ToolshopOptions = { apiURL: string };
 
type PageObjects = { header: HeaderMenu; home: HomePage; categoryPage: CategoryPage };
type WorkerFixtures = ToolshopOptions & { pre: Preconditions };
 
export const test = base.extend<PageObjects, WorkerFixtures>({
  apiURL: ['', { option: true, scope: 'worker' }],
  // Checked once at the start of the worker; the suite runs with 1 worker, so once per run.
  pre: [async ({ apiURL }, use) => { await use(await checkPreconditions(apiURL)); }, { scope: 'worker', auto: true }],
  header: async ({ page }, use) => { await use(new HeaderMenu(page)); },
  home: async ({ page }, use) => { await use(new HomePage(page)); },
  categoryPage: async ({ page }, use) => { await use(new CategoryPage(page)); },
});
 
export { expect };
