# API Payload Testing Automation with Claude Code

## 1. The Idea (Overview)

As a QA engineer, I test APIs in Postman by manually changing payload values (like `firstname`, `lastname`, `gender`) and re-sending the request every time. This is slow and repetitive, especially for edge cases.

**The goal:** Automate this with Claude Code. I tell Claude Code which API to hit, give it the base payload, and tell it which field(s) to test with what rules. Claude Code then:

1. Generates all the payload variations for that field automatically (changing **only** that field).
2. Executes the API requests one by one.
3. Creates result files showing exactly which test cases **passed** and which **failed**, with the payload used — so I can understand failures without re-running anything manually.

**Benefit:** No more manual payload editing in Postman. Less human effort, faster testing, and a permanent record of results.

---

## 2. Current Manual Workflow (The Problem)

Today, for every single test case I have to:

1. Open the request in Postman.
2. Manually edit one field in the payload (e.g., change `firstname` to a 101-character string).
3. Click **Send**.
4. Read the response and note down pass/fail somewhere.
5. Change the payload again for the next variation… and repeat.

**Example of the pain:** To verify "firstname accepts only 100 characters," I need to manually try:
- 99 characters → should pass
- 100 characters → should pass
- 101 characters → should fail
- empty value, missing field, special characters, numbers, spaces only…

That's 7–10 manual payload edits **for one field of one API**. Multiply that across fields and APIs, and it's hours of repetitive work.

---

## 3. Target Automated Workflow (The Solution)

The new flow with Claude Code:

```
Me (input)                     Claude Code (does the work)              Output
─────────────                  ───────────────────────────              ──────
API endpoint + method    ───►  1. Generates payload variations   ───►  results/report.csv
Headers / auth token           2. Changes ONLY the field under test    results/report.md
Base payload (valid one)       3. Sends each request to the API        (pass/fail per case)
Field(s) to test               4. Checks actual vs expected response
Validation rules               5. Writes pass/fail result files
```

**Step by step:**

1. **I provide** the API details: URL, method (POST/PUT…), headers/auth, and a working base payload (copied from Postman).
2. **I specify** the field to test and its rule, e.g. *"firstname — max 100 characters"* or *"gender — only accepts male/female/other"*.
3. **Claude Code generates** the test-case payloads. Every variation keeps all other fields at their valid baseline values — only the field under test changes.
4. **Claude Code executes** each request against the API.
5. **Claude Code validates** each response: does the actual status code / error message match what was expected for that case?
6. **Claude Code writes** the results into files (see section 6) — separated into passed and failed cases, with the exact payload used for each.

---

## 4. Test Case Generation Strategy

For each field, Claude Code should automatically generate variations like these:

**Text field with a length limit (e.g., firstname ≤ 100 chars):**

| # | Test Case | Value | Expected |
|---|-----------|-------|----------|
| 1 | Just below limit | 99 characters | ✅ Accepted (200/201) |
| 2 | Exactly at limit | 100 characters | ✅ Accepted (200/201) |
| 3 | Just above limit | 101 characters | ❌ Rejected (400/422) |
| 4 | Far above limit | 500 characters | ❌ Rejected (400/422) |
| 5 | Empty string | `""` | Depends on rule (required?) |
| 6 | Field missing | key removed from payload | Depends on rule |
| 7 | Null value | `null` | Depends on rule |
| 8 | Whitespace only | `"   "` | Usually ❌ Rejected |
| 9 | Special characters | `"@#$%^&*"` | Depends on rule |
| 10 | Numbers in name | `"John123"` | Depends on rule |

**Enum/choice field (e.g., gender):**

| # | Test Case | Value | Expected |
|---|-----------|-------|----------|
| 1 | Each valid value | `"male"`, `"female"`, `"other"` | ✅ Accepted |
| 2 | Invalid value | `"abc"` | ❌ Rejected |
| 3 | Wrong case | `"MALE"` | Depends on rule |
| 4 | Empty / missing / null | — | Depends on rule |

> The same pattern applies to lastname (≤ 200 chars), email format, phone numbers, dates, etc. I just state the rule; Claude Code derives the cases.

---

## 5. What I Need to Prepare Before Each Run (Input Checklist)

Before asking Claude Code to run tests, have these ready (all copyable from Postman):

- [ ] **API endpoint URL** and **HTTP method** (POST, PUT, …)
- [ ] **Headers** — Content-Type, Authorization token, API keys, etc.
- [ ] **Base payload** — one complete, valid payload that currently works
- [ ] **Field(s) to test** — e.g., `firstname`
- [ ] **Validation rule(s)** — e.g., "max 100 characters, required, letters only"
- [ ] **Expected status codes** — what the API returns on success (200/201) and on validation failure (400/422)
- [ ] Which environment to hit (dev / QA / staging — **never production**)

---

## 6. Output Files (Pass/Fail Reports)

After every run, results are saved into a `results/` folder with two files:

### a) CSV file — `results/api-test-results-<date>.csv` (open in Excel, filter by Pass/Fail)

```csv
Test No, Field Tested, Test Case, Value Used, Expected, Actual Status, Result
1, firstname, 99 chars (below limit), "aaa…(99)", 201, 201, PASS
2, firstname, 100 chars (at limit), "aaa…(100)", 201, 201, PASS
3, firstname, 101 chars (above limit), "aaa…(101)", 400, 201, FAIL
4, firstname, empty string, "", 400, 400, PASS
```

### b) Markdown report — `results/api-test-report-<date>.md` (human-readable summary)

```markdown
# API Test Report — POST /api/users — 2026-07-19

**Total: 10 | Passed: 8 ✅ | Failed: 2 ❌**

## ❌ Failed Cases (fix these!)
| # | Test Case | Value | Expected | Actual | Payload Used |
|---|-----------|-------|----------|--------|--------------|
| 3 | 101 chars firstname | aaa…(101) | 400 | 201 | {...full payload...} |

## ✅ Passed Cases
| # | Test Case | Expected | Actual |
|---|-----------|----------|--------|
| 1 | 99 chars firstname | 201 | 201 |
```

The failed section always includes the exact payload sent, so I can immediately see **what is failing and why** — and reproduce it in Postman if needed.

---

## 7. What I Need to Know / Learn

To use this workflow confidently, I should be comfortable with:

1. **Claude Code basics** — how to start a session, give it a clear prompt with the API details, and review the files it creates.
2. **Exporting request details from Postman** — copying the URL, headers, and raw payload (Postman's "Code" button can even generate the full curl command).
3. **HTTP status codes** — success codes (200, 201) vs validation errors (400, 422) vs auth errors (401, 403), so I can define "expected" results correctly.
4. **Reading the reports** — filtering the CSV in Excel and reading the Markdown failure table.
5. *(Optional, later)* **Newman (Postman CLI)** — if I ever want these tests to run on a schedule or in CI without opening Claude Code.

---

## 8. How to Actually Run a Test (Step by Step)

1. Open Claude Code in this project folder.
2. Paste a prompt like:

   > Test this API for me:
   > - **URL:** `POST https://dev-api.example.com/api/users`
   > - **Headers:** `Content-Type: application/json`, `Authorization: Bearer <token>`
   > - **Base payload:**
   >   ```json
   >   { "firstname": "John", "lastname": "Doe", "gender": "male", "email": "john@test.com" }
   >   ```
   > - **Field to test:** `firstname` — required, max 100 characters
   > - **Success response:** 201 | **Validation error:** 400
   >
   > Generate all edge-case variations for firstname (change only that field), execute them against the API, and save the pass/fail results as CSV and Markdown in a `results/` folder.

3. Let Claude Code generate the variations, run the requests, and write the report files.
4. Open `results/api-test-results-<date>.csv` and `results/api-test-report-<date>.md`.
5. Review the **Failed** section, raise bugs for genuine failures, and re-run after fixes.

Repeat step 2 with a different field (e.g., `lastname` — max 200 characters) — nothing else changes.

---

## 9. Future Enhancements (Optional)

- **Reusable API spec files** — write each API's fields + rules once in a small file (e.g., `specs/users-api.md`); then just say "test the users API, firstname field."
- **Permanent test script** — have Claude Code generate a reusable Python/Node script or Newman collection so the same tests re-run without regenerating them.
- **Multi-field testing** — test several fields (or combinations) in one run.
- **CI integration** — run these tests automatically on every deployment and email/Slack the report.
