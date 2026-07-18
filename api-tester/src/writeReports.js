/**
 * STEP 3 of the flow (docs/plan.md, Section 6 — Output Files)
 *
 * Writes the results into the results/ folder as two files:
 *   1. api-test-results-<date>.csv  → open in Excel, filter by PASS/FAIL
 *   2. api-test-report-<date>.md    → human-readable report; failed cases
 *                                     come FIRST with the exact payload used
 */

const fs = require('fs');
const path = require('path');

// Excel-safe CSV cell: wrap in quotes, double any quotes inside
function csvCell(value) {
  return `"${String(value).replace(/"/g, '""')}"`;
}

/*function writeCsvReport(results, filePath) {
  const header = 'Test No,Field Tested,Test Case,Value Used,Expected Status,Actual Status,Result';

  const rows = results.map((r) =>
    [r.testNo, r.field, r.testCase, r.value, r.expectedStatus, r.actualStatus, r.result]
      .map(csvCell)
      .join(',')
  );

  fs.writeFileSync(filePath, [header, ...rows].join('\n'), 'utf8');
}*/

function writeMarkdownReport(config, results, filePath, dateLabel) {
  const passed = results.filter((r) => r.result === 'PASS');
  const failed = results.filter((r) => r.result === 'FAIL');

  const lines = [];
  lines.push(`# API Test Report — ${config.method} ${config.url} — ${dateLabel}`);
  lines.push('');
  lines.push(`**Total: ${results.length} | Passed: ${passed.length} ✅ | Failed: ${failed.length} ❌**`);
  lines.push('');

  // ── Failed cases first — these are what need attention ──
  lines.push('## ❌ Failed Cases (need attention!)');
  lines.push('');
  if (failed.length === 0) {
    lines.push('None — all test cases passed. 🎉');
    lines.push('');
  } else {
    lines.push('| # | Field | Test Case | Value | Expected | Actual |');
    lines.push('|---|-------|-----------|-------|----------|--------|');
    for (const r of failed) {
      lines.push(`| ${r.testNo} | ${r.field} | ${r.testCase} | ${r.value} | ${r.expectedStatus} | ${r.actualStatus} |`);
    }
    lines.push('');

    // For every failed case: the exact payload sent + the API's answer,
    // so the failure can be reproduced in Postman immediately.
    for (const r of failed) {
      lines.push(`### Failed case #${r.testNo} — ${r.field}: ${r.testCase}`);
      lines.push('');
      lines.push('**Payload sent:**');
      lines.push('');
      lines.push('```json');
      lines.push(JSON.stringify(r.payload, null, 2));
      lines.push('```');
      lines.push('');
      lines.push(`**API responded with status ${r.actualStatus}:**`);
      lines.push('');
      lines.push('```json');
      lines.push(r.responseBody || '(empty response body)');
      lines.push('```');
      lines.push('');
    }
  }

  // ── Passed cases ──
  lines.push('## ✅ Passed Cases');
  lines.push('');
  lines.push('| # | Field | Test Case | Value | Expected | Actual |');
  lines.push('|---|-------|-----------|-------|----------|--------|');
  for (const r of passed) {
    lines.push(`| ${r.testNo} | ${r.field} | ${r.testCase} | ${r.value} | ${r.expectedStatus} | ${r.actualStatus} |`);
  }
  lines.push('');

  fs.writeFileSync(filePath, lines.join('\n'), 'utf8');
}

// ── Main function: create the results/ folder and both report files ──
function writeReports(config, results) {
  const resultsDir = path.join(__dirname, '..', 'results');
  fs.mkdirSync(resultsDir, { recursive: true });

  // e.g. 2026-07-19_14-30-05 — includes time so re-runs never overwrite older reports
  const now = new Date();
  const dateLabel = now.toISOString().slice(0, 10);
  const stamp = now.toISOString().slice(0, 19).replace('T', '_').replace(/:/g, '-');

  const csvPath = path.join(resultsDir, `api-test-results-${stamp}.csv`);
  const mdPath = path.join(resultsDir, `api-test-report-${stamp}.md`);

  writeCsvReport(results, csvPath);
  writeMarkdownReport(config, results, mdPath, dateLabel);

  return { csvPath, mdPath };
}

module.exports = { writeReports };
