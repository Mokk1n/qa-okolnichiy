// PR 6, part A, variant 2 "Categories and filters": GET /api/doughs of QuickPizza against its SLO.
//
// SLO, valid for a load of 2 requests per second during 40 s:
//   1) 90 % of requests are faster than 400 ms;
//   2) 99 % of requests are faster than 1 000 ms;
//   3) errors are below 1 %;
//   4) at least 99 % of responses are correct.
// Limits of the service owner for every run: at most 5 VUs, 5 requests per second and 50 s, GET only.
//
//   debugging, 1 VU for 5 s:       k6 run -e PROFILE=debug k6/doughs-slo.js
//   the SLO is met:                k6 run k6/doughs-slo.js
//   one more component, not met:   k6 run -e EXTRA_P95_MS=80 k6/doughs-slo.js
import http from 'k6/http';
import { check } from 'k6';

const URL = 'https://quickpizza.grafana.com/api/doughs';
// The service accepts any 16 Latin letters or digits: the example value of the variants document, not a secret.
const TOKEN = 'abcdef0123456789';
const DEBUG = __ENV.PROFILE === 'debug';

const responseTime = ['p(90)<400', 'p(99)<1000']; // SLO components 1 and 2
if (__ENV.EXTRA_P95_MS) responseTime.push(`p(95)<${Number(__ENV.EXTRA_P95_MS)}`);

export const options = {
  scenarios: {
    slo: {
      executor: 'constant-arrival-rate',
      rate: DEBUG ? 1 : 2,
      timeUnit: '1s',
      duration: DEBUG ? '5s' : '40s',
      preAllocatedVUs: DEBUG ? 1 : 5,
      maxVUs: DEBUG ? 1 : 5,
      gracefulStop: '5s',
    },
  },
  thresholds: {
    'http_req_duration{name:doughs}': responseTime,
    http_req_failed: ['rate<0.01'], // SLO component 3
    checks: ['rate>=0.99'], // SLO component 4
  },
  summaryTrendStats: ['avg', 'min', 'med', 'max', 'p(90)', 'p(95)', 'p(99)'],
};

/** Correct response of variant 2: status 200 and three doughs, each with a name. */
function isCorrect(res) {
  if (res.status !== 200) return false;
  const doughs = res.json('doughs');
  return Array.isArray(doughs) && doughs.length === 3 && doughs.every((d) => typeof d.name === 'string' && d.name !== '');
}

export function setup() {
  console.log(`Run: ${new Date().toISOString()}, GET ${URL}, ${DEBUG ? 'debugging' : '2 requests/s, 40 s'}`);
}

// One check per response, so the rate of the metric checks is exactly the share of correct responses.
export default function () {
  const res = http.get(URL, { headers: { Authorization: `Token ${TOKEN}` }, tags: { name: 'doughs' } });
  check(res, { 'correct response: status 200 and 3 doughs, each with a name': isCorrect });
}
