/**
 * API Payload Testing Automation — implements docs/plan.md
 *
 * Run with:  node runTests.js
 *
 * The whole flow in 3 steps (one file per step in src/):
 *   1. generateTestCases.js → creates payload variations per field rules
 *   2. executeTests.js      → sends each payload to the API, compares results
 *   3. writeReports.js      → saves CSV + Markdown reports into results/
 *
 * All inputs (API URL, headers, base payload, fields + rules) live in config.json —
 * to test a different API or field, you ONLY edit config.json, never this code.
 */

const config = require('./config.json');
const { generateTestCases } = require('./src/generateTestCases');
const { executeTests } = require('./src/executeTests');
const { writeReports } = require('./src/writeReports');

async function main() {
  console.log(`\n🧪 API Payload Tester — ${config.apiName}`);
  console.log(`   Target: ${config.method} ${config.url}\n`);

  // STEP 1 — Generate the test cases from the rules in config.json
  const testCases = generateTestCases(config);
  console.log(`📋 Step 1: Generated ${testCases.length} test cases for ${config.fieldsToTest.length} field(s):`);
  for (const field of config.fieldsToTest) {
    const count = testCases.filter((t) => t.field === field.path).length;
    console.log(`   - ${field.path} (${field.type}) → ${count} cases`);
  }

  // STEP 2 — Execute every test case against the real API
  console.log(`\n🚀 Step 2: Executing tests...\n`);
  const results = await executeTests(config, testCases);

  // STEP 3 — Write the pass/fail report files
  const { csvPath, mdPath } = writeReports(config, results);

  // Final summary
  const passed = results.filter((r) => r.result === 'PASS').length;
  const failed = results.filter((r) => r.result === 'FAIL').length;
  console.log(`\n📊 Step 3: Done! Total: ${results.length} | Passed: ${passed} ✅ | Failed: ${failed} ❌`);
  console.log(`\n📁 Reports saved:`);
  console.log(`   CSV      → ${csvPath}`);
  console.log(`   Markdown → ${mdPath}\n`);

  // Exit code 1 when anything failed — useful later for CI pipelines
  process.exitCode = failed > 0 ? 1 : 0;
}

main().catch((err) => {
  console.error('💥 Unexpected error while running tests:', err);
  process.exitCode = 1;
});
