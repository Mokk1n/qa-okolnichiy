import { test, expect } from '../support/fixtures';
import { CHILDREN } from '../support/reference';

// PR 6, variant 2 "Categories and filters": regression tests of incidents found by the synthetic monitoring
// (k6/categories-monitoring.js).
test.describe('Regression tests of incidents', () => {
  // Incident of PR 6: on with-bugs the subcategories Chisels and Measures are missing from Hand Tools (В-3).
  // TC-09 and TC-10 are marked Not run when Chisels and Measures are missing (precondition PRE-1), so they
  // never fail because of this incident. TC-25 has no precondition: the missing subcategories make it fail.
  test('TC-25 New in PR 6 The Hand Tools page offers all its subcategories, Chisels and Measures included', async ({ home, header, categoryPage }) => {
    await home.open();
    await header.openCategory('Hand Tools');
    await categoryPage.expectHeading('Hand Tools');
    const offered = (await categoryPage.filter.childrenOf('Hand Tools')).map(c => c.name);
    const missing = CHILDREN['Hand Tools'].filter(name => !offered.includes(name));
    expect(missing, 'subcategories of Hand Tools missing from the filter By category').toEqual([]);
  });
});
