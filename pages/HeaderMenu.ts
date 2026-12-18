import { Locator, Page, expect } from '@playwright/test';

/** Drop-down menu "Categories" in the site header. */
export class HeaderMenu {
  readonly toggle: Locator;
  readonly items: Locator;

  constructor(private readonly page: Page) {
    // data-test="nav-categories" is a <button> on v5 and an <a> on with-bugs; the attribute is the same.
    this.toggle = page.locator('[data-test="nav-categories"]');
    this.items = page.locator('li.dropdown:has([data-test="nav-categories"]) .dropdown-menu .dropdown-item');
  }

  async open(): Promise<void> {
    await this.toggle.click();
    await expect(this.items.first()).toBeVisible();
  }

  /** Texts of all items of the opened menu. */
  async itemTexts(): Promise<string[]> {
    await this.open();
    const texts = (await this.items.allInnerTexts()).map(t => t.trim());
    await this.page.keyboard.press('Escape');
    return texts;
  }

  /** Opens a category page through the menu, as a user does. */
  async openCategory(name: string): Promise<void> {
    await this.clickItem(name);
    await expect(this.page).toHaveURL(/\/category\//);
  }

  /** Clicks an item of the menu by its text; unlike openCategory, it does not expect a category page. */
  async clickItem(name: string): Promise<void> {
    await this.open();
    await this.items.filter({ hasText: new RegExp(`^\\s*${name}\\s*$`) }).click();
  }
}
