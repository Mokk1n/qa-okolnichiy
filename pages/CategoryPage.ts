import { Locator, Page, expect } from '@playwright/test';
import { CategoryFilter } from './CategoryFilter';
import { ProductList } from './ProductList';

/** Page .../category/:name with the heading, the filter "By category" and the product cards. */
export class CategoryPage {
  readonly heading: Locator;
  readonly panel: Locator;
  readonly sort: Locator;
  readonly filter: CategoryFilter;
  readonly products: ProductList;

  constructor(private readonly page: Page) {
    this.heading = page.locator('[data-test="page-title"]');
    this.panel = page.locator('div[data-test="filters"]');
    this.sort = this.panel.locator('[data-test="sort"]');
    this.filter = new CategoryFilter(this.panel);
    this.products = new ProductList(page);
  }

  /** Chooses a sorting option by its label and returns the cards after the list is reloaded. */
  async sortBy(label: string): Promise<string[]> {
    return this.products.afterSortChange(async () => {
      await this.sort.selectOption({ label });
    });
  }

  /** Computed text-align of the heading "Category: ...". */
  async headingAlignment(): Promise<string> {
    await expect(this.heading).toBeVisible();
    return this.heading.evaluate(el => getComputedStyle(el).textAlign);
  }

  async expectHeading(category: string): Promise<void> {
    await expect(this.heading).toHaveText(new RegExp(`^\\s*Category:\\s*${category}\\s*$`));
  }

  /** Checks a category in the filter and returns the cards after the list is reloaded. */
  async tick(name: string): Promise<string[]> {
    return this.products.afterFilterChange(() => this.filter.checkbox(name).check());
  }

  /** Unchecks a category in the filter and returns the cards after the list is reloaded. */
  async untick(name: string): Promise<string[]> {
    return this.products.afterFilterChange(() => this.filter.checkbox(name).uncheck());
  }

  /** Reloads the page (F5) and waits for the filter and the cards. */
  async reload(): Promise<void> {
    await this.page.reload();
    await this.panel.getByText('By category:').waitFor();
  }
}
