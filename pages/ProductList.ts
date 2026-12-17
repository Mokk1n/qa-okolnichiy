import { Locator, Page, expect } from '@playwright/test';

/** Product cards of the home page or of a category page. */
export class ProductList {
  readonly names: Locator;

  constructor(private readonly page: Page) {
    this.names = page.locator('[data-test="product-name"]');
  }

  /**
   * Names of the cards on the current page once the list has stopped changing:
   * a polling assertion reads the names every 300 ms until two reads in a row are equal.
   */
  async read(): Promise<string[]> {
    await expect(this.names.first()).toBeVisible();
    let previous: string[] = [];
    await expect
      .poll(async () => {
        const current = (await this.names.allInnerTexts()).map(t => t.trim());
        const stable = current.join('|') === previous.join('|');
        previous = current;
        return stable;
      }, { message: 'the list of product cards stops changing', intervals: [300], timeout: 10_000 })
      .toBe(true);
    return previous;
  }

  /**
   * Performs an action that changes the filter and waits until the new list is loaded:
   * the request for products is answered and the list reports data-test="filter_completed".
   */
  async afterFilterChange(action: () => Promise<void>): Promise<string[]> {
    const response = this.page.waitForResponse(r => /\/products(\?|$)/.test(r.url()) && r.request().method() !== 'OPTIONS');
    await action();
    await response;
    await expect(this.page.locator('[data-test="filter_completed"]')).toBeAttached();
    return this.read();
  }
}
