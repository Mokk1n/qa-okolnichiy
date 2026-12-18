import { test, expect } from '../support/fixtures';

// Part B of PR 5, variant 2 "Categories and filters": tests added for the seeded defects of with-bugs
// (sprint5-with-bugs/testSessions/listOfBugs.md of Toolshop) that the suite of PR 4 did not detect.
// Each test passes on v5 and fails on with-bugs because of its seeded defect (number in the comment).

// Items of the menu outside variant 2 (PR 4, document of the variants): not used as data.
const OUTSIDE_VARIANT = ['Special Tools', 'Rentals'];

// The layout of with-bugs depends only on the user agent string (BrowserDetectorService of the UI),
// so Chromium with the user agent of Edge or Firefox gets the same layout as these browsers.
const EDGE_UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0';
const FIREFOX_UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:133.0) Gecko/20100101 Firefox/133.0';

const escapeRegExp = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

test.describe('Seeded defects of with-bugs', () => {
  // Seeded defect #2: sorting on the category page works the other way around.
  test('TC-18 New in PR 5 Sorting Name (A - Z) on the category page orders the cards from A to Z', async ({ home, header, categoryPage }) => {
    await home.open();
    await header.openCategory('Hand Tools');
    await categoryPage.products.read();
    const cards = await categoryPage.sortBy('Name (A - Z)');
    const aToZ = [...cards].sort((a, b) => a.localeCompare(b, 'en', { sensitivity: 'base' }));
    expect(cards, 'cards after the option Name (A - Z)').toEqual(aToZ);
  });

  // Seeded defect #3: the category Chainsaw of the menu leads to a 404 page.
  test('TC-19 New in PR 5 Every category item of the Categories menu opens a category page with products', async ({ home, header, categoryPage }) => {
    await home.open();
    const items = (await header.itemTexts()).filter(i => !OUTSIDE_VARIANT.includes(i));
    expect(items, 'category items of the menu').toEqual(expect.arrayContaining(['Hand Tools', 'Power Tools']));
    for (const item of items) {
      await home.open();
      await header.clickItem(item);
      await expect.soft(categoryPage.heading, `${item}: heading of a category page`)
        .toHaveText(new RegExp(`^\\s*Category:\\s*${escapeRegExp(item)}\\s*$`, 'i'));
      await expect.soft(categoryPage.products.names.first(), `${item}: product cards`).toBeVisible();
    }
  });

  // Seeded defect #4: some product names on the category page are aligned to the right.
  test('TC-20 New in PR 5 Product names on the category pages are not aligned to the right', async ({ home, header, categoryPage }) => {
    const rightAligned: string[] = [];
    for (const category of ['Hand Tools', 'Power Tools']) {
      await home.open();
      await header.openCategory(category);
      const layout = await categoryPage.products.nameLayout();
      expect(layout.length, `cards of ${category}`).toBeGreaterThan(0);
      rightAligned.push(...layout.filter(n => n.textAlign === 'right' || n.textAlign === 'end').map(n => `${category}: ${n.name}`));
    }
    expect(rightAligned, 'product names aligned to the right').toEqual([]);
  });

  test.describe('with the user agent of Edge', () => {
    test.use({ userAgent: EDGE_UA });

    // Seeded defect #5: the title of the category page is centred in Edge.
    test('TC-21 New in PR 5 In Edge the title of the category page is not centred', async ({ home, header, categoryPage }) => {
      await home.open();
      await header.openCategory('Hand Tools');
      await categoryPage.expectHeading('Hand Tools');
      expect(await categoryPage.headingAlignment(), 'text-align of the title in Edge').not.toBe('center');
    });
  });

  test.describe('with the user agent of Firefox', () => {
    test.use({ userAgent: FIREFOX_UA });

    // Seeded defect #6: product names on the category page are prevented from wrapping in Firefox.
    test('TC-22 New in PR 5 In Firefox product names on the category page can wrap', async ({ home, header, categoryPage }) => {
      await home.open();
      await header.openCategory('Hand Tools');
      const noWrap = (await categoryPage.products.nameLayout()).filter(n => n.whiteSpace === 'nowrap').map(n => n.name);
      expect(noWrap, 'product names that cannot wrap in Firefox').toEqual([]);
    });
  });

  // Seeded defect #94: the filters of the home page have no fieldset.
  test('TC-24 New in PR 5 The By category filter of the home page is a group named Categories', async ({ home }) => {
    await home.open();
    await expect(home.categoryGroup(), 'fieldset of the filter By category with the legend Categories').toContainText('Hand Tools');
  });
});
