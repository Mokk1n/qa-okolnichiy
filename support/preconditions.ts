import { request } from '@playwright/test';
 
type TreeNode = { id: string | number; name: string; parent_id: string | number | null; sub_categories?: TreeNode[] };
 
export type Preconditions = {
  /** PRE-1: Hand Tools contains the subcategories Chisels and Measures. */
  pre1: boolean;
  /** PRE-2: Other contains Tool Belts, Storage Solutions, Workbench, Safety Gear, Fasteners. */
  pre2: boolean;
  /** Children of each root category on the version under test. */
  children: Record<string, string[]>;
};
 
/**
 * Checks the shared preconditions once per run with GET /categories/tree of the same version.
 * Test cases that depend on them are marked Not run with this one reason.
 */
export async function checkPreconditions(apiURL: string): Promise<Preconditions> {
  const ctx = await request.newContext({ baseURL: apiURL, extraHTTPHeaders: { Accept: 'application/json' } });
  try {
    const res = await ctx.get('/categories/tree');
    if (!res.ok()) throw new Error(`Precondition check failed: GET /categories/tree returned ${res.status()}`);
    const tree = (await res.json()) as TreeNode[];
    const children: Record<string, string[]> = {};
    for (const root of tree.filter(c => c.parent_id === null)) {
      children[root.name] = (root.sub_categories ?? []).map(c => c.name);
    }
    const has = (root: string, names: string[]) => names.every(n => (children[root] ?? []).includes(n));
    const pre1 = has('Hand Tools', ['Chisels', 'Measures']);
    const pre2 = has('Other', ['Tool Belts', 'Storage Solutions', 'Workbench', 'Safety Gear', 'Fasteners']);
    console.log(`PRE-1 (Hand Tools contains Chisels and Measures): ${pre1 ? 'met' : 'NOT met'}; Hand Tools children: ${(children['Hand Tools'] ?? []).join(', ') || 'none'}`);
    console.log(`PRE-2 (Other contains Tool Belts, Storage Solutions, Workbench, Safety Gear, Fasteners): ${pre2 ? 'met' : 'NOT met'}; Other children: ${(children['Other'] ?? []).join(', ') || 'none'}`);
    return { pre1, pre2, children };
  } finally {
    await ctx.dispose();
  }
}
 
export const NOT_RUN_PRE1 = 'Not run: PRE-1 is not met on this version (Hand Tools has no Chisels and Measures in the database)';
export const NOT_RUN_PRE2 = 'Not run: PRE-2 is not met on this version (Other has no subcategories in the database)';
