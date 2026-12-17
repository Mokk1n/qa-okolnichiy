import { test, expect } from '../support/fixtures';
import { NOT_RUN_PRE1, NOT_RUN_PRE2 } from '../support/preconditions';
import { ALL_SUBCATEGORIES, CHILDREN, PAGE_SIZE, PRODUCTS, ROOTS } from '../support/reference';

// Part B of PR 4, variant 2 "Categories and filters".
// Each test name starts with the ID of the PR 3 test case; the assertions follow its Expected result.
// Product lists are compared as sets: the order of cards is not part of requirements В-2 and В-4.

/** Marks the test Not run with the reason of the shared precondition and prints the reason into the output. */
function notRunIf(condition: boolean, id: string, reason: string): void {
  if (condition) console.log(`${id} ${reason}`);
  test.skip(condition, reason);
}

test.describe('Categories and filters', () => {
  test('TC-02 One checked subcategory narrows the list to its products', async ({ home, header, categoryPage }) => {
    await home.open();
    await header.openCategory('Hand Tools');
    await categoryPage.expectHeading('Hand Tools');
    const cards = await categoryPage.tick('Hammer');
    expect(cards).toHaveLength(PRODUCTS.hammer.length);
    expect(new Set(cards)).toEqual(new Set(PRODUCTS.hammer));
  });

  test('TC-03 Two checked subcategories show the union of their products', async ({ home, header, categoryPage }) => {
    await home.open();
    await header.openCategory('Hand Tools');
    await categoryPage.tick('Hammer');
    const cards = await categoryPage.tick('Screwdriver');
    const union = [...PRODUCTS.hammer, ...PRODUCTS.screwdriver];
    expect(cards).toHaveLength(union.length);
    expect(new Set(cards)).toEqual(new Set(union));
  });

  test('TC-04 The root checkbox checks all children and shows all products', async ({ home, header, categoryPage, pre }) => {
    await home.open();
    await header.openCategory('Hand Tools');
    // Expected result updated under the line Run: the children present on the version are taken from the
    // precondition check (PRE-1); on v5 these are all 7 children of CHILDREN['Hand Tools'].
    const expectedChildren = pre.children['Hand Tools'] ?? [];
    await expect(categoryPage.filter.checkbox('Hand Tools'), 'root Hand Tools has a checkbox').toHaveCount(1);
    const cards = await categoryPage.tick('Hand Tools');
    const children = await categoryPage.filter.childrenOf('Hand Tools');
    expect(children.map(c => c.name).sort()).toEqual([...expectedChildren].sort());
    expect(children.filter(c => !c.checked).map(c => c.name), 'children left unchecked').toEqual([]);
    expect(cards).toHaveLength(PAGE_SIZE);
    for (const name of cards) expect(PRODUCTS.handTools, `${name} is a Hand Tools product`).toContain(name);
  });

  test('TC-05 The Categories menu contains the root categories', async ({ home, header }) => {
    await home.open();
    const items = await header.itemTexts();
    expect(items).toEqual(expect.arrayContaining(ROOTS));
    expect(items.filter(i => ALL_SUBCATEGORIES.includes(i)), 'subcategories in the menu').toEqual([]);
  });

  test('TC-06 Every filter root is present in the menu', async ({ home, header }) => {
    await home.open();
    const filterRoots = (await home.filter.tree()).map(n => n.name);
    expect(filterRoots).toEqual(expect.arrayContaining(ROOTS));
    const menu = await header.itemTexts();
    // Only the roots of the test case (ROOTS: Hand Tools, Power Tools, Other) are compared:
    // the public v5 server also shows temporary roots that other users create in their own tests.
    expect(ROOTS.filter(r => !menu.includes(r)), 'filter roots missing from the menu').toEqual([]);
  });

  test('TC-07 Power Tools opens through the menu with its products', async ({ home, header, categoryPage }) => {
    await home.open();
    await header.openCategory('Power Tools');
    await categoryPage.expectHeading('Power Tools');
    const cards = await categoryPage.products.read();
    expect(cards).toHaveLength(PRODUCTS.powerTools.length);
    expect(new Set(cards)).toEqual(new Set(PRODUCTS.powerTools));
  });

  test('TC-08 The child category Drill filters the product list', async ({ home, header, categoryPage }) => {
    await home.open();
    await header.openCategory('Power Tools');
    const cards = await categoryPage.tick('Drill');
    expect(cards).toHaveLength(PRODUCTS.drill.length);
    expect(new Set(cards)).toEqual(new Set(PRODUCTS.drill));
  });

  test('TC-09 The Hand Tools page contains all Hand Tools subcategories', async ({ home, header, categoryPage, pre }) => {
    notRunIf(!pre.pre1, 'TC-09', NOT_RUN_PRE1);
    await home.open();
    await header.openCategory('Hand Tools');
    const roots = await categoryPage.filter.tree();
    expect(roots.map(r => r.name)).toEqual(['Hand Tools']);
    const children = (roots[0]?.children ?? []).map(c => c.name);
    expect(children).toEqual(expect.arrayContaining(CHILDREN['Hand Tools']));
    const foreign = [...CHILDREN['Power Tools'], ...CHILDREN['Other']];
    expect(children.filter(c => foreign.includes(c)), 'children of Power Tools or Other').toEqual([]);
  });

  test('TC-10 The home-page filter shows roots with their children', async ({ home, pre }) => {
    notRunIf(!pre.pre1 || !pre.pre2, 'TC-10', [!pre.pre1 ? NOT_RUN_PRE1 : '', !pre.pre2 ? NOT_RUN_PRE2 : ''].filter(Boolean).join('; '));
    await home.open();
    const tree = await home.filter.tree();
    for (const root of ROOTS) {
      const node = tree.find(n => n.name === root);
      expect(node, root).toBeTruthy();
      expect(node!.children.map(c => c.name), `children of ${root}`).toEqual(expect.arrayContaining(CHILDREN[root]));
    }
  });

  test('TC-11 Checking and unchecking one subcategory restores the full list', async ({ home, header, categoryPage }) => {
    await home.open();
    await header.openCategory('Hand Tools');
    const s0 = await categoryPage.products.read();
    expect(s0).toHaveLength(PAGE_SIZE);
    const s1 = await categoryPage.tick('Hammer');
    expect(new Set(s1)).toEqual(new Set(PRODUCTS.hammer));
    const back = await categoryPage.untick('Hammer');
    expect(new Set(back)).toEqual(new Set(s0));
  });

  test('TC-12 Adding and removing a second subcategory', async ({ home, header, categoryPage }) => {
    await home.open();
    await header.openCategory('Hand Tools');
    const s1 = await categoryPage.tick('Hammer');
    expect(new Set(s1)).toEqual(new Set(PRODUCTS.hammer));
    const s2 = await categoryPage.tick('Screwdriver');
    expect(new Set(s2)).toEqual(new Set([...PRODUCTS.hammer, ...PRODUCTS.screwdriver]));
    const back = await categoryPage.untick('Screwdriver');
    expect(new Set(back)).toEqual(new Set(PRODUCTS.hammer));
  });

  test('TC-13 Reloading the page resets the filter state', async ({ home, header, categoryPage }) => {
    await home.open();
    await header.openCategory('Hand Tools');
    const s0 = await categoryPage.products.read();
    await categoryPage.tick('Hammer');
    await categoryPage.reload();
    const checked = (await categoryPage.filter.tree()).flatMap(r => [r, ...r.children]).filter(n => n.checked).map(n => n.name);
    expect(checked, 'checked categories after F5').toEqual([]);
    const after = await categoryPage.products.read();
    expect(new Set(after)).toEqual(new Set(s0));
  });
});
