import { Locator, expect } from '@playwright/test';

export type CategoryNode = { name: string; hasCheckbox: boolean; checked: boolean; children: CategoryNode[] };

/**
 * The "By category" block of the filter panel (home page and category page).
 * The tree is read from the structure of the block, not from class names of a version:
 * each category is a div.checkbox with its label; subcategories are div.checkbox nested in it.
 */
export class CategoryFilter {
  constructor(private readonly panel: Locator) {}

  /**
   * Categories and other filter blocks are loaded separately, so the first div.checkbox
   * of the panel is not necessarily a category. Wait until the "By category" block
   * itself shows at least one category, then read it.
   */
  async tree(): Promise<CategoryNode[]> {
    await this.panel.getByText('By category:').waitFor();
    await expect
      .poll(async () => (await this.read()).length, {
        message: 'the "By category" block shows at least one category',
        timeout: 10_000,
      })
      .toBeGreaterThan(0);
    return this.read();
  }

  private read(): Promise<CategoryNode[]> {
    return this.panel.evaluate((panel) => {
      const headers = Array.from(panel.querySelectorAll('h4'));
      const start = headers.find(h => /by category/i.test(h.textContent ?? ''));
      const end = headers.find(h => /by brand/i.test(h.textContent ?? ''));
      const inBlock = (el: Element) =>
        !!start && !!(start.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING) &&
        (!end || !!(end.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_PRECEDING));
      const all = Array.from(panel.querySelectorAll('div.checkbox')).filter(inBlock);
      const parentOf = (el: Element) => el.parentElement?.closest('div.checkbox') ?? null;
      const node = (el: Element): CategoryNode => {
        const label = el.querySelector(':scope > label');
        const input = label?.querySelector('input[type="checkbox"]') as HTMLInputElement | null;
        return {
          name: (label?.textContent ?? '').trim(),
          hasCheckbox: !!input,
          checked: !!input?.checked,
          children: all.filter(c => parentOf(c) === el).map(node),
        };
      };
      return all.filter(el => !parentOf(el) || !all.includes(parentOf(el) as Element)).map(node);
    });
  }

  /** Children of a root category as shown in the filter. */
  async childrenOf(root: string): Promise<CategoryNode[]> {
    const r = (await this.tree()).find(n => n.name === root);
    return r ? r.children : [];
  }

  /** Checkbox of a category, found by its label text. */
  checkbox(name: string): Locator {
    return this.panel.getByRole('checkbox', { name, exact: true });
  }
}