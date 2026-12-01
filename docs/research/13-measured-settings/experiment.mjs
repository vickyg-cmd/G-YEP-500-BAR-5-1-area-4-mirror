import http from 'node:http';

const SAMPLES_PER_SERVICE = 25;
const PAUSE_BETWEEN_CALLS_MS = 300;
const MILLISECONDS_PER_SIMULATED_SECOND = 100;
const NEVER = 1_000_000;

const SERVICES = [
  { name: 'GitHub', method: 'GET', url: 'https://api.github.com/repos/nodejs/node/issues?per_page=30' },
  { name: 'Todoist', method: 'GET', url: 'https://api.todoist.com/api/v1/tasks' },
  { name: 'Notion', method: 'GET', url: 'https://api.notion.com/v1/users' },
  { name: 'Dropbox', method: 'POST', url: 'https://api.dropboxapi.com/2/users/get_current_account' },
];

const HOURLY_LIMITS = [
  { name: 'GitHub', requestsPerHour: 5000 },
  { name: 'Todoist', requestsPerHour: 4000 },
];

const TIMEOUT_CANDIDATES = [2, 5, 10, 30];
const TIMEOUT_MARGIN = 3;
const INTERVAL_CANDIDATES = [5, 10, 15, 30, 60];
const WORKFLOW_COUNTS = [10, 25, 50, 100];
const WORKFLOWS_THAT_MUST_FIT = 50;
const WORKFLOWS_OF_ONE_USER = 10;
const LARGEST_SHARE_OF_LIMIT = 0.5;
const ATTEMPT_CANDIDATES = [2, 3, 4, 5];
const FIRST_DELAY_CANDIDATES = [1, 2, 3, 5];
const OUTAGES_IN_SECONDS = [2, 5, 10, 20, 60];
const OUTAGE_TO_RECOVER = 10;
const LONGEST_FAILURE_IN_SECONDS = 30;
const MAXIMUM_WAIT_IN_SECONDS = 3600;

function sleep(milliseconds) {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

function percentile(sortedValues, share) {
  const index = Math.min(sortedValues.length - 1, Math.ceil(share * sortedValues.length) - 1);
  return sortedValues[index];
}

function row(values) {
  console.log(values.map((value) => String(value).padEnd(14)).join(''));
}

async function measureOneCall(service) {
  const start = performance.now();
  try {
    const response = await fetch(service.url, {
      method: service.method,
      signal: AbortSignal.timeout(30_000),
    });
    await response.arrayBuffer();
    return { milliseconds: performance.now() - start, status: response.status };
  } catch (error) {
    return { milliseconds: performance.now() - start, status: error.name };
  }
}

async function measureAnswerTimes() {
  console.log('\n## 1. Answer times of the services');
  console.log(`${SAMPLES_PER_SERVICE} calls per service, one after another, ${PAUSE_BETWEEN_CALLS_MS} ms apart, no token.\n`);
  row(['service', 'statuses', 'p50 ms', 'p95 ms', 'p99 ms', 'max ms']);
  const allTimes = [];
  const results = [];
  for (const service of SERVICES) {
    const times = [];
    const statuses = new Set();
    for (let sample = 0; sample < SAMPLES_PER_SERVICE; sample++) {
      const call = await measureOneCall(service);
      times.push(call.milliseconds);
      statuses.add(call.status);
      await sleep(PAUSE_BETWEEN_CALLS_MS);
    }
    times.sort((a, b) => a - b);
    allTimes.push(...times);
    const result = {
      name: service.name,
      p50: percentile(times, 0.5),
      p95: percentile(times, 0.95),
      p99: percentile(times, 0.99),
      max: times.at(-1),
    };
    results.push(result);
    row([
      service.name,
      [...statuses].join(','),
      result.p50.toFixed(0),
      result.p95.toFixed(0),
      result.p99.toFixed(0),
      result.max.toFixed(0),
    ]);
  }
  return { results, allTimes };
}

function chooseTimeout({ results, allTimes }) {
  console.log('\n## 2. Action timeout');
  const slowestP99 = Math.max(...results.map((result) => result.p99));
  const neededSeconds = (slowestP99 * TIMEOUT_MARGIN) / 1000;
  console.log(`Slowest p99: ${slowestP99.toFixed(0)} ms. Goal: at least ${TIMEOUT_MARGIN} times it (${neededSeconds.toFixed(2)} s), and as short as possible.\n`);
  row(['timeout s', 'calls cut', `hung check of ${WORKFLOWS_THAT_MUST_FIT}`, 'meets goal']);
  let chosen;
  for (const seconds of TIMEOUT_CANDIDATES) {
    const callsCut = allTimes.filter((time) => time > seconds * 1000).length;
    const meetsGoal = seconds >= neededSeconds;
    if (meetsGoal && chosen === undefined) {
      chosen = seconds;
    }
    row([seconds, `${callsCut} of ${allTimes.length}`, `${seconds * WORKFLOWS_THAT_MUST_FIT} s`, meetsGoal ? 'yes' : 'no']);
  }
  console.log(`\nChosen timeout: ${chosen} s`);
  return chosen;
}

async function runOneCheck(workflowCount, answerTimes) {
  const start = performance.now();
  for (let workflow = 0; workflow < workflowCount; workflow++) {
    await sleep(answerTimes[(workflow * 7) % answerTimes.length]);
  }
  return (performance.now() - start) / 1000;
}

async function chooseInterval({ allTimes }) {
  console.log('\n## 3. Check interval');
  console.log('A check asks each enabled workflow\'s Action one after another, as hook-scheduler.ts does. Each fake Action waits a measured answer time.\n');
  row(['workflows', 'check lasts']);
  const durations = new Map();
  for (const count of WORKFLOW_COUNTS) {
    const seconds = await runOneCheck(count, allTimes);
    durations.set(count, seconds);
    row([count, `${seconds.toFixed(1)} s`]);
  }
  const mustFit = durations.get(WORKFLOWS_THAT_MUST_FIT);
  console.log(`\nGoals: a check of ${WORKFLOWS_THAT_MUST_FIT} workflows ends before the next one; ${WORKFLOWS_OF_ONE_USER} workflows of one user use at most ${LARGEST_SHARE_OF_LIMIT * 100} % of a service's hourly limit; then the smallest delay.\n`);
  row(['interval s', 'calls/h each', ...HOURLY_LIMITS.map((limit) => `${limit.name} share`), 'mean delay', 'meets goals']);
  let chosen;
  for (const seconds of INTERVAL_CANDIDATES) {
    const callsPerHour = 3600 / seconds;
    const shares = HOURLY_LIMITS.map((limit) => (callsPerHour * WORKFLOWS_OF_ONE_USER) / limit.requestsPerHour);
    const fits = mustFit <= seconds;
    const meetsGoals = fits && shares.every((share) => share <= LARGEST_SHARE_OF_LIMIT);
    if (meetsGoals && chosen === undefined) {
      chosen = seconds;
    }
    row([
      seconds,
      callsPerHour,
      ...shares.map((share) => `${(share * 100).toFixed(0)} %`),
      `${seconds / 2} s`,
      meetsGoals ? 'yes' : fits ? 'no: limit' : 'no: too slow',
    ]);
  }
  console.log(`\nChosen interval: ${chosen} s`);
  return chosen;
}

function startFlakyService() {
  let outageEndsAt = 0;
  let calls = 0;
  const server = http.createServer((request, response) => {
    calls++;
    response.statusCode = performance.now() < outageEndsAt ? 503 : 200;
    response.end();
  });
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      resolve({
        url: `http://127.0.0.1:${server.address().port}/`,
        startOutage(seconds) {
          calls = 0;
          outageEndsAt = performance.now() + seconds * MILLISECONDS_PER_SIMULATED_SECOND;
        },
        callCount: () => calls,
        close: () => server.close(),
      });
    });
  });
}

function secondsBeforeRetry(policy, failedAttempts) {
  const doubledDelay = policy.firstDelayInSeconds * 2 ** (failedAttempts - 1);
  return Math.min(doubledDelay, MAXIMUM_WAIT_IN_SECONDS);
}

async function callWithRetries(url, policy) {
  for (let attempt = 1; attempt <= policy.maxAttempts; attempt++) {
    const response = await fetch(url);
    if (response.ok) {
      return true;
    }
    if (attempt < policy.maxAttempts) {
      await sleep(secondsBeforeRetry(policy, attempt) * MILLISECONDS_PER_SIMULATED_SECOND);
    }
  }
  return false;
}

async function tryPolicy(service, policy, outageSeconds) {
  service.startOutage(outageSeconds);
  const start = performance.now();
  const recovered = await callWithRetries(service.url, policy);
  const seconds = (performance.now() - start) / MILLISECONDS_PER_SIMULATED_SECOND;
  return { recovered, seconds, calls: service.callCount() };
}

async function chooseRetries() {
  console.log('\n## 4. Retries');
  console.log(`A local service answers 503 during an outage, then 200. Each REAction call starts with the outage. 1 simulated second = ${MILLISECONDS_PER_SIMULATED_SECOND} ms.`);
  console.log(`Goals: recover an outage of ${OUTAGE_TO_RECOVER} s; a service that never comes back fails within ${LONGEST_FAILURE_IN_SECONDS} s; then the fewest calls, then the shortest failure.\n`);
  const service = await startFlakyService();
  row(['attempts', 'first delay', ...OUTAGES_IN_SECONDS.map((seconds) => `outage ${seconds} s`), 'never back', 'meets goals']);
  const candidates = [];
  for (const maxAttempts of ATTEMPT_CANDIDATES) {
    for (const firstDelayInSeconds of FIRST_DELAY_CANDIDATES) {
      const policy = { maxAttempts, firstDelayInSeconds };
      const outcomes = [];
      for (const outage of OUTAGES_IN_SECONDS) {
        outcomes.push(await tryPolicy(service, policy, outage));
      }
      const failure = await tryPolicy(service, policy, NEVER);
      const recoversGoal = outcomes[OUTAGES_IN_SECONDS.indexOf(OUTAGE_TO_RECOVER)].recovered;
      const failsInTime = failure.seconds <= LONGEST_FAILURE_IN_SECONDS;
      const meetsGoals = recoversGoal && failsInTime;
      candidates.push({ policy, failure, meetsGoals });
      row([
        maxAttempts,
        `${firstDelayInSeconds} s`,
        ...outcomes.map((outcome) => (outcome.recovered ? `ok, ${outcome.calls} calls` : 'failed')),
        `${failure.seconds.toFixed(0)} s, ${failure.calls} calls`,
        meetsGoals ? 'yes' : 'no',
      ]);
    }
  }
  service.close();
  const chosen = candidates
    .filter((candidate) => candidate.meetsGoals)
    .sort((a, b) => a.failure.calls - b.failure.calls || a.failure.seconds - b.failure.seconds)[0];
  console.log(`\nChosen: ${chosen.policy.maxAttempts} attempts, first delay ${chosen.policy.firstDelayInSeconds} s`);
  return chosen.policy;
}

console.log(`# Research 13: measured settings. Run on ${new Date().toISOString()}, Node ${process.version}`);
const measured = await measureAnswerTimes();
const timeout = chooseTimeout(measured);
const interval = await chooseInterval(measured);
const retries = await chooseRetries();
console.log('\n## Result');
console.log(`HOOK_ACTION_TIMEOUT_IN_SECONDS=${timeout}`);
console.log(`HOOK_CHECK_INTERVAL_IN_SECONDS=${interval}`);
console.log(`RETRY_MAX_ATTEMPTS=${retries.maxAttempts}`);
console.log(`RETRY_FIRST_DELAY_IN_SECONDS=${retries.firstDelayInSeconds}`);
