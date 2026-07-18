/**
 * STEP 2 of the flow (docs/plan.md, Section 3 — Target Automated Workflow)
 *
 * Takes the generated test cases and, one by one:
 *   1. Makes a fresh copy of the base payload
 *   2. Changes ONLY the field under test (every other field stays valid)
 *   3. Sends the request to the API
 *   4. Compares actual status code vs expected status code → PASS / FAIL
 *
 * Uses Node's built-in fetch (Node 18+) — no extra packages needed.
 */

// ── Small helpers to work with nested fields like "patient.demographics.gender" ──

// setByPath(obj, "patient.firstName", "xyz")  → obj.patient.firstName = "xyz"
function setByPath(obj, path, value) {
  const keys = path.split('.');
  const lastKey = keys.pop();
  let target = obj;
  for (const key of keys) target = target[key];
  target[lastKey] = value;
}

// deleteByPath(obj, "patient.firstName")  → removes the key completely
function deleteByPath(obj, path) {
  const keys = path.split('.');
  const lastKey = keys.pop();
  let target = obj;
  for (const key of keys) target = target[key];
  delete target[lastKey];
}

// Short, readable version of the tested value for the reports
// (a 500-character string would make the CSV unreadable)
function displayValue(testCase) {
  if (testCase.action === 'remove') return '<field removed>';
  const v = testCase.value;
  if (v === null) return 'null';
  if (v === '') return '"" (empty)';
  if (typeof v === 'string' && v.trim() === '') return `"${v}" (whitespace only)`;
  if (typeof v === 'string' && v.length > 30) return `"${v.slice(0, 10)}..." (${v.length} chars)`;
  return `"${v}"`;
}

// ── Main function: run every test case against the real API ──
async function executeTests(config, testCases) {
  const results = [];
  let testNo = 1;

  for (const testCase of testCases) {
    // 1. Fresh copy of the valid base payload
    const payload = structuredClone(config.basePayload);

    // 2. Change ONLY the field under test
    if (testCase.action === 'remove') {
      deleteByPath(payload, testCase.field);
    } else {
      setByPath(payload, testCase.field, testCase.value);
    }

    // 3. What status code do we expect for this case?
    const expectedStatus =
      testCase.expected === 'accept'
        ? config.expectedStatus.success
        : config.expectedStatus.validationError;

    // 4. Send the request
    let actualStatus;
    let responseBody = '';
    try {
      const response = await fetch(config.url, {
        method: config.method,
        headers: config.headers,
        body: JSON.stringify(payload),
      });
      actualStatus = response.status;
      responseBody = await response.text();
    } catch (err) {
      actualStatus = `NETWORK ERROR (${err.message})`;
    }

    // 5. Compare expected vs actual → PASS / FAIL
    const result = actualStatus === expectedStatus ? 'PASS' : 'FAIL';

    console.log(
      `  ${result === 'PASS' ? '✅' : '❌'} [${result}] #${testNo} ${testCase.field} — ${testCase.name} ` +
      `(expected ${expectedStatus}, got ${actualStatus})`
    );

    results.push({
      testNo: testNo++,
      field: testCase.field,
      testCase: testCase.name,
      value: displayValue(testCase),
      expectedStatus,
      actualStatus,
      result,
      payload,       // full payload used — shown in the report for failed cases
      responseBody,  // what the API answered — helps understand failures
    });
  }

  return results;
}

module.exports = { executeTests };
