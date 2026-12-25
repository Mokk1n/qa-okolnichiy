// PR 6, part B, variant 2 "Categories and filters": synthetic monitoring of the Toolshop API.
//
// One virtual user repeats the requests of a visitor of the area and checks every answer.
// The same file runs on both versions; the address of the API is the variable BASE_URL:
//   k6 run -e BASE_URL=https://api.practicesoftwaretesting.com k6/categories-monitoring.js
//   k6 run -e BASE_URL=https://api-with-bugs.practicesoftwaretesting.com k6/categories-monitoring.js
// Limits of every run: 1 VU, a pause of at least 5 s, at most 60 s, GET only (variant 2 needs no login).
import http from 'k6/http';
import { check, sleep } from 'k6';

const BASE_URL = __ENV.BASE_URL;
if (!BASE_URL) throw new Error('BASE_URL is not set: see the commands at the top of this file');

export const options = {
  scenarios: {
    monitoring: { executor: 'per-vu-iterations', vus: 1, iterations: 6, maxDuration: '55s', gracefulStop: '5s' },
  },
  // Alert rules; because of them k6 also prints the share of successful checks of each kind.
  thresholds: {
    'checks{kind:availability}': ['rate>=0.99'],
    'checks{kind:behaviour}': ['rate>=0.99'],
    // Н-1 of PR 1: the product list is updated within 2 s; here only the API part of this time.
    'http_req_duration{name:products}': ['max<2000'],
  },
};

// ---------- expected results ----------
// Category names: requirements В-3 and В-5 of PR 1. IDs differ between the versions, so they are never written here.
const CHILDREN = {
  'Hand Tools': ['Hammer', 'Hand Saw', 'Wrench', 'Screwdriver', 'Pliers', 'Chisels', 'Measures'],
  'Power Tools': ['Grinder', 'Sander', 'Saw', 'Drill'],
  Other: ['Tool Belts', 'Storage Solutions', 'Workbench', 'Safety Gear', 'Fasteners'],
};
const ALL_NAMES = [...Object.keys(CHILDREN), ...Object.values(CHILDREN).flat()];

// The category schema of PR 4 (postman/category.schema.json, oracle: v5), field by field.
const isUlid = (v) => typeof v === 'string' && /^[0-9A-HJKMNP-TV-Z]{26}$/.test(v);
const isText = (v) => typeof v === 'string' && v.length > 0;
const SCHEMA = {
  id: isUlid,
  parent_id: (v) => v === null || isUlid(v),
  name: isText,
  slug: isText,
  sub_categories: (v) => Array.isArray(v) && v.every((c) => !badField(c, Object.keys(SCHEMA))),
};
const badField = (category, fields) => fields.find((f) => !SCHEMA[f](category?.[f]));

// ---------- helpers ----------
// A "problem" is a text: '' means that the answer is as expected, anything else says what is wrong.

/** The status is 200 and the given fields of every category match the schema. */
function fieldsProblem(res, categories, fields = Object.keys(SCHEMA)) {
  if (res.status !== 200) return `status ${res.status}, body ${String(res.body).slice(0, 80)}`;
  if (categories.length === 0) return 'no category in the answer';
  const bad = categories.find((c) => badField(c, fields));
  if (!bad) return '';
  const field = badField(bad, fields);
  return `${bad.name}: ${field} = ${JSON.stringify(bad[field])} (${typeof bad[field]})`;
}

/** Every expected name is present. Extra names are allowed: visitors of the public v5 add their own categories. */
function missingProblem(expected, categories) {
  const names = categories.map((c) => c.name);
  const missing = expected.filter((n) => !names.includes(n));
  return missing.length === 0 ? '' : `missing: ${missing.join(', ')}`;
}

/** The list of items that must not be in the answer is empty. */
const extraProblem = (items) => (items.length === 0 ? '' : `unexpected: ${items.map((i) => i.name).join(', ')}`);

const get = (path, name) => http.get(`${BASE_URL}${path}`, { headers: { Accept: 'application/json' }, tags: { name } });
const list = (v) => (Array.isArray(v) ? v : []);

/** Body of the answer, or null if it is not JSON. */
function json(res) {
  try {
    return res.json();
  } catch {
    return null;
  }
}

/** One check of the behaviour; the reason of a failure is printed once, in the first iteration. */
function behaviour(name, problem) {
  check(problem, { [name]: (p) => p === '' }, { kind: 'behaviour' });
  if (problem !== '' && __ITER === 0) console.warn(`${name} -> ${problem}`);
}

// ---------- one visit ----------
export function setup() {
  console.log(`Run: ${new Date().toISOString()}, ${BASE_URL}`);
}

export default function () {
  // Input 1: the category tree. Its status is the availability check.
  const treeRes = get('/categories/tree', 'tree');
  check(treeRes, { 'availability: GET /categories/tree returns 200': (r) => r.status === 200 }, { kind: 'availability' });
  const roots = list(json(treeRes));
  const handTools = roots.find((c) => c.name === 'Hand Tools');
  const childrenOf = (name) => list(roots.find((c) => c.name === name)?.sub_categories);
  const hammer = childrenOf('Hand Tools').find((c) => c.name === 'Hammer');
  behaviour('1 GET /categories/tree: fields match the PR 4 schema', fieldsProblem(treeRes, roots));
  behaviour(
    '1 GET /categories/tree: Hand Tools has its 7 subcategories (В-3)',
    missingProblem(CHILDREN['Hand Tools'], childrenOf('Hand Tools')),
  );
  behaviour(
    '1 GET /categories/tree: Power Tools has its 4, Other its 5 subcategories (В-5)',
    missingProblem([...CHILDREN['Power Tools'], ...CHILDREN.Other], [...childrenOf('Power Tools'), ...childrenOf('Other')]),
  );

  // Input 2: the flat list of categories; it has no field sub_categories.
  const listRes = get('/categories', 'list');
  const categories = list(json(listRes));
  behaviour(
    '2 GET /categories: 200, fields match the PR 4 schema',
    fieldsProblem(listRes, categories, ['id', 'parent_id', 'name', 'slug']),
  );
  behaviour('2 GET /categories: contains the 3 roots and their 16 subcategories (В-5)', missingProblem(ALL_NAMES, categories));

  // Input 3: the subtree of Hand Tools; its ID comes from input 1.
  const subtreeRes = get(`/categories/tree/${handTools?.id}`, 'subtree');
  const subtree = json(subtreeRes);
  behaviour('3 GET /categories/tree/{id}: 200, fields match the PR 4 schema', fieldsProblem(subtreeRes, [subtree]));
  behaviour(
    '3 GET /categories/tree/{id}: Hand Tools with its 7 subcategories (В-3)',
    subtree?.name === 'Hand Tools'
      ? missingProblem(CHILDREN['Hand Tools'], list(subtree.sub_categories))
      : 'Hand Tools is not in the answer',
  );

  // Input 4: the search by name.
  const searchRes = get('/categories/search?q=Hammer', 'search');
  const found = list(json(searchRes));
  behaviour('4 GET /categories/search?q=Hammer: 200, fields match the PR 4 schema', fieldsProblem(searchRes, found));
  behaviour(
    '4 GET /categories/search?q=Hammer: Hammer is found, every name contains "hammer"',
    missingProblem(['Hammer'], found) || extraProblem(found.filter((c) => !c.name.toLowerCase().includes('hammer'))),
  );

  // Input 5: products of the subcategory Hammer; its ID comes from input 1.
  const productsRes = get(`/products?by_category=${hammer?.id}`, 'products');
  const products = list(json(productsRes)?.data);
  behaviour(
    '5 GET /products?by_category={id}: 200, category fields match the PR 4 schema',
    fieldsProblem(productsRes, products.map((p) => p.category), ['id', 'name', 'slug']),
  );
  behaviour(
    '5 GET /products?by_category={id}: every product of the page belongs to Hammer',
    products.length === 0 ? 'no products' : extraProblem(products.filter((p) => p.category?.id !== hammer?.id)),
  );

  sleep(5);
}
