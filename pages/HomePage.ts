import { Locator, Page } from '@playwright/test';
import { CategoryFilter } from './CategoryFilter';
import { ProductList } from './ProductList';

/** Home page with the product overview and the filter "By category" in the side panel. */
export class HomePage {
  readonly panel: Locator;
  readonly filter: CategoryFilter;
  readonly products: ProductList;

  constructor(private readonly page: Page) {
    this.panel = page.locator('div[data-test="filters"]');
    this.filter = new CategoryFilter(this.panel);
    this.products = new ProductList(page);
  }

  /** The filter "By category" as an accessible group: a fieldset whose legend names it "Categories". */
  categoryGroup(): Locator {
    return this.panel.getByRole('group', { name: 'Categories', exact: true }).first();
  }

  /** The home page is the entry point of the site; all other pages are opened through the menu. */
  async open(): Promise<void> {
    await this.page.goto('/');
    await this.panel.getByText('By category:').waitFor();
  }
}
