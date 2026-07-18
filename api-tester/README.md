# API Payload Tester

This tool implements the idea in [`docs/plan.md`](../docs/plan.md):
instead of manually editing payloads in Postman for every edge case, you describe
the field rules **once** in `config.json`, run **one command**, and get pass/fail
report files automatically.

## How it works (3 steps, 1 file per step)

```
config.json                  ← YOU edit only this (API details + field rules)
     │
     ▼
src/generateTestCases.js     ← Step 1: creates edge-case payload variations
     │                                 (only the field under test changes)
     ▼
src/executeTests.js          ← Step 2: sends each payload to the API,
     │                                 compares expected vs actual status
     ▼
src/writeReports.js          ← Step 3: writes results/ CSV + Markdown reports
```

## How to run

```bash
# 1. Start the API you want to test (in another terminal)
cd ../medical-records-api
npm run dev

# 2. Run the tester
cd ../api-tester
node runTests.js
```

No packages to install — it uses only built-in Node.js features (Node 18+).

## Where the results go

After every run, two files appear in `results/` (timestamped, never overwritten):

| File | Use it for |
|---|---|
| `api-test-results-<date>.csv` | Open in Excel, filter the Result column by PASS/FAIL |
| `api-test-report-<date>.md` | Read failures first — each failed case shows the exact payload sent and the API's response |

## How to test a different field (or a different API)

Edit **only `config.json`**:

```json
{
  "url": "http://localhost:3000/api/medical-records",   ← API endpoint
  "headers": { "Content-Type": "application/json" },    ← add Authorization here if needed
  "expectedStatus": { "success": 201, "validationError": 400 },
  "basePayload": { ... },                               ← one valid working payload
  "fieldsToTest": [
    { "path": "patient.firstName", "type": "text", "rules": { "maxLength": 100, "required": true } },
    { "path": "patient.demographics.gender", "type": "enum", "rules": { "allowedValues": ["male", "female", "other"], "required": true } }
  ]
}
```

- `path` — the field to test, using dots for nesting (e.g. `doctor.demographics.email`)
- `type: "text"` — generates 10 cases: below/at/above the length limit, empty, missing, null, whitespace, special characters, numbers
- `type: "enum"` — generates cases for each valid value, invalid value, wrong case, empty, missing, null

Everything else (generating, executing, reporting) happens automatically.
