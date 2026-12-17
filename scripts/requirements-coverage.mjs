// Requirements coverage gate: which requirements have at least one automated test?
// A test is linked to a test case by its ID at the start of the test name ("TC-02 ...").
// Adapted to the repository of variant 2 (three changes against the script of the course):
//   1) the Postman collection is in postman/, not in api/;
//   2) the test case IDs of PR 3-5 have no area segment: TC-02, not TC-RENT-01;
//   3) an ID counts only in the name of a Playwright test or of a request of the collection.
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const trace = JSON.parse(readFileSync('requirements/trace.json', 'utf8'));

function files(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? files(join(dir, e.name)) : [join(dir, e.name)],
  );
}

// test('TC-02 ...') / test.skip('TC-02 ...') in tests/*.ts; "name": "TC-02 ..." of a request in postman/*.json
const TEST_NAME = /\btest(?:\.\w+)?\(\s*['"`](TC-\d+)\b/g;
const REQUEST_NAME = /"name"\s*:\s*"(TC-\d+)\b/g;

const sources = [...files('tests'), ...files('postman')].filter((f) => /\.(ts|json)$/.test(f));
const automated = new Set();
for (const file of sources) {
  const text = readFileSync(file, 'utf8');
  for (const match of text.matchAll(file.endsWith('.ts') ? TEST_NAME : REQUEST_NAME)) {
    automated.add(match[1]);
  }
}
console.log(`Automated test cases: ${[...automated].sort().join(', ')}`);

let covered = 0;
for (const req of trace.requirements) {
  const linked = Object.entries(trace.testCases)
    .filter(([, reqs]) => reqs.includes(req.id))
    .map(([id]) => id);
  const tests = linked.filter((id) => automated.has(id));
  const manual = linked.filter((id) => !automated.has(id));
  if (tests.length > 0) covered++;
  const note = linked.length === 0 ? '(no test case)' : manual.length > 0 ? `(not automated: ${manual.join(', ')})` : '';
  console.log([req.id, tests.length > 0 ? 'covered' : 'NOT COVERED', tests.join(', '), note].filter(Boolean).join('  '));
}

const percent = Math.round((covered / trace.requirements.length) * 100);
console.log(`Requirements coverage: ${covered}/${trace.requirements.length} = ${percent}% (threshold ${trace.threshold}%)`);
if (percent < trace.threshold) {
  console.error('Quality gate failed: requirements coverage is below the threshold');
  process.exit(1);
}
