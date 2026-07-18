# Building a Medical Records API with Express.js

> **Goal:** Build a REST API using **Node.js + Express** that accepts a **large JSON payload** containing:
> - Patient information (with demographics + address)
> - Doctor information (with demographics + address)
> - Tests conducted by the doctor on that patient
>
> This guide is written so that anyone — even someone new to Express — can read it top to bottom and start building.

---

## Table of Contents

1. [What We Are Building](#1-what-we-are-building)
2. [Prerequisites](#2-prerequisites)
3. [Designing the Payload First](#3-designing-the-payload-first)
4. [Project Setup](#4-project-setup)
5. [Folder Structure](#5-folder-structure)
6. [Step 1 — Basic Express Server](#6-step-1--basic-express-server)
7. [Step 2 — Accepting Large Payloads](#7-step-2--accepting-large-payloads)
8. [Step 3 — Defining the Route](#8-step-3--defining-the-route)
9. [Step 4 — Validating the Payload](#9-step-4--validating-the-payload)
10. [Step 5 — The Controller (Handling the Request)](#10-step-5--the-controller-handling-the-request)
11. [Step 6 — Error Handling](#11-step-6--error-handling)
12. [Running & Testing the API](#12-running--testing-the-api)
13. [API Response Formats](#13-api-response-formats)
14. [Next Steps / Future Enhancements](#14-next-steps--future-enhancements)

---

## 1. What We Are Building

A single API endpoint:

```
POST /api/medical-records
```

It receives **one big JSON payload** describing a complete medical record — the patient, the doctor, and all tests the doctor conducted — validates it, and responds with success or a clear validation error.

**Flow diagram:**

```
Client (Postman / App)
        │  POST /api/medical-records  (large JSON payload)
        ▼
Express Server
        │ 1. Body parser (accepts large JSON, e.g. up to 10 MB)
        │ 2. Validation (are all required fields present & correct?)
        │ 3. Controller (process/save the record)
        ▼
Response:  201 Created (success)  OR  400 Bad Request (validation errors)
```

---

## 2. Prerequisites

Install/know these before starting:

| Requirement | Why | Check with |
|---|---|---|
| **Node.js** (v18 or newer) | Runs the JavaScript server | `node -v` |
| **npm** (comes with Node) | Installs packages | `npm -v` |
| **Postman** (or curl) | To test the API | — |
| Basic JavaScript knowledge | Writing the code | — |

> Download Node.js from https://nodejs.org (LTS version).

---

## 3. Designing the Payload First

**Always design the payload before writing code.** This is the contract between the client and the API.

Notice that **patient** and **doctor** share the same shape (demographics + address), so we design one reusable structure for both.

### Full example payload

```json
{
  "patient": {
    "firstName": "Rahul",
    "lastName": "Sharma",
    "demographics": {
      "dateOfBirth": "1990-05-14",
      "gender": "male",
      "bloodGroup": "B+",
      "maritalStatus": "married",
      "nationality": "Indian",
      "phone": "+91-9876543210",
      "email": "rahul.sharma@example.com"
    },
    "address": {
      "line1": "Flat 402, Green Residency",
      "line2": "MG Road",
      "city": "Pune",
      "state": "Maharashtra",
      "postalCode": "411001",
      "country": "India"
    }
  },
  "doctor": {
    "firstName": "Anita",
    "lastName": "Deshmukh",
    "registrationNumber": "MH-MED-2015-45821",
    "specialization": "Cardiology",
    "demographics": {
      "dateOfBirth": "1980-11-02",
      "gender": "female",
      "phone": "+91-9812345678",
      "email": "dr.anita@hospital.com"
    },
    "address": {
      "line1": "City Care Hospital",
      "line2": "Baner Road",
      "city": "Pune",
      "state": "Maharashtra",
      "postalCode": "411045",
      "country": "India"
    }
  },
  "testsConducted": [
    {
      "testName": "ECG",
      "testCode": "ECG-01",
      "conductedOn": "2026-07-18T10:30:00Z",
      "result": "Normal sinus rhythm",
      "status": "completed",
      "remarks": "No abnormalities detected"
    },
    {
      "testName": "Blood Pressure",
      "testCode": "BP-02",
      "conductedOn": "2026-07-18T10:45:00Z",
      "result": "130/85 mmHg",
      "status": "completed",
      "remarks": "Slightly elevated, monitor weekly"
    },
    {
      "testName": "Lipid Profile",
      "testCode": "LIP-05",
      "conductedOn": "2026-07-18T11:00:00Z",
      "result": "Pending lab report",
      "status": "pending",
      "remarks": ""
    }
  ]
}
```

### Field rules (validation contract)

| Section | Field | Type | Required | Rule |
|---|---|---|---|---|
| patient/doctor | `firstName` | string | ✅ | 1–100 characters |
| patient/doctor | `lastName` | string | ✅ | 1–200 characters |
| demographics | `dateOfBirth` | string | ✅ | Valid date, format `YYYY-MM-DD`, not in future |
| demographics | `gender` | string | ✅ | One of: `male`, `female`, `other` |
| demographics | `phone` | string | ✅ | Valid phone format |
| demographics | `email` | string | ✅ | Valid email format |
| demographics | `bloodGroup` | string | ❌ | e.g. `A+`, `B+`, `O-`, `AB+` |
| address | `line1` | string | ✅ | 1–255 characters |
| address | `city` / `state` / `country` | string | ✅ | 1–100 characters |
| address | `postalCode` | string | ✅ | 4–10 characters |
| doctor | `registrationNumber` | string | ✅ | Unique doctor registration ID |
| doctor | `specialization` | string | ✅ | 1–100 characters |
| testsConducted | (array) | array | ✅ | At least 1 test |
| test item | `testName`, `testCode` | string | ✅ | Non-empty |
| test item | `conductedOn` | string | ✅ | Valid ISO date-time |
| test item | `status` | string | ✅ | One of: `completed`, `pending`, `cancelled` |

> 💡 **QA tip:** This table doubles as your test-case source — every rule here is an edge case to test (boundaries, missing fields, invalid enums).

---

## 4. Project Setup

Open a terminal in your project folder and run:

```bash
# 1. Create the project folder and enter it
mkdir medical-records-api
cd medical-records-api

# 2. Initialize a Node project (creates package.json)
npm init -y

# 3. Install the packages we need
npm install express joi
npm install --save-dev nodemon
```

**What each package does:**

| Package | Purpose |
|---|---|
| `express` | The web framework — routing, request/response handling |
| `joi` | Payload validation — declares rules and checks incoming JSON |
| `nodemon` (dev only) | Auto-restarts the server when you save a file |

Add these scripts inside `package.json`:

```json
"scripts": {
  "start": "node src/server.js",
  "dev": "nodemon src/server.js"
}
```

---

## 5. Folder Structure

Keep the code organized so each file has one job:

```
medical-records-api/
├── package.json
└── src/
    ├── server.js                     # Entry point — starts the server
    ├── app.js                        # Express app setup (middleware, routes)
    ├── routes/
    │   └── medicalRecords.routes.js  # URL definitions
    ├── controllers/
    │   └── medicalRecords.controller.js  # Request handling logic
    ├── validations/
    │   └── medicalRecords.validation.js  # Joi schemas (payload rules)
    └── middlewares/
        └── errorHandler.js           # Central error handling
```

**Why this structure?** Routes only map URLs, validations only check data, controllers only contain logic. Anyone joining the project instantly knows where to look.

---

## 6. Step 1 — Basic Express Server

**`src/server.js`** — starts the server:

```js
const app = require('./app');

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`✅ Medical Records API running at http://localhost:${PORT}`);
});
```

**`src/app.js`** — configures Express:

```js
const express = require('express');
const medicalRecordsRoutes = require('./routes/medicalRecords.routes');
const errorHandler = require('./middlewares/errorHandler');

const app = express();

// ── Middleware ──────────────────────────────────────────
// Parse JSON bodies. The "limit" option is what allows LARGE payloads.
app.use(express.json({ limit: '10mb' }));

// ── Routes ──────────────────────────────────────────────
app.use('/api/medical-records', medicalRecordsRoutes);

// Health check — quick way to verify the server is up
app.get('/health', (req, res) => res.json({ status: 'ok' }));

// ── Error handling (must be last) ───────────────────────
app.use(errorHandler);

module.exports = app;
```

---

## 7. Step 2 — Accepting Large Payloads

⚠️ **This is the key point for our requirement.** By default, Express's JSON parser rejects bodies larger than **100 KB** with a `413 Payload Too Large` error. A full medical record (patient + doctor + many tests) can easily exceed that.

The fix is the `limit` option (already added above):

```js
app.use(express.json({ limit: '10mb' }));
```

| Limit | When to use |
|---|---|
| `100kb` (default) | Small forms — too small for our case |
| `1mb` – `10mb` | ✅ Large structured records like ours |
| `50mb`+ | Only if embedding files/base64 images — prefer file upload (multer) instead |

> 🔒 **Note:** Don't set the limit unnecessarily high — very large limits make it easier for someone to overload your server with huge requests. `10mb` is a sensible ceiling for JSON records.

---

## 8. Step 3 — Defining the Route

**`src/routes/medicalRecords.routes.js`**

```js
const express = require('express');
const router = express.Router();

const { createMedicalRecord } = require('../controllers/medicalRecords.controller');
const { validateMedicalRecord } = require('../validations/medicalRecords.validation');

// POST /api/medical-records
// 1. validateMedicalRecord runs first (checks the payload)
// 2. createMedicalRecord runs only if validation passes
router.post('/', validateMedicalRecord, createMedicalRecord);

module.exports = router;
```

---

## 9. Step 4 — Validating the Payload

**`src/validations/medicalRecords.validation.js`**

Because patient and doctor share demographics + address, we define those schemas **once** and reuse them:

```js
const Joi = require('joi');

// ── Reusable sub-schemas ─────────────────────────────────
const addressSchema = Joi.object({
  line1: Joi.string().min(1).max(255).required(),
  line2: Joi.string().max(255).allow('').optional(),
  city: Joi.string().min(1).max(100).required(),
  state: Joi.string().min(1).max(100).required(),
  postalCode: Joi.string().min(4).max(10).required(),
  country: Joi.string().min(1).max(100).required(),
});

const demographicsSchema = Joi.object({
  dateOfBirth: Joi.date().iso().max('now').required(),
  gender: Joi.string().valid('male', 'female', 'other').required(),
  bloodGroup: Joi.string()
    .valid('A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-')
    .optional(),
  maritalStatus: Joi.string().optional(),
  nationality: Joi.string().max(100).optional(),
  phone: Joi.string().pattern(/^[+0-9\-() ]{7,20}$/).required(),
  email: Joi.string().email().required(),
});

// ── Person schemas (reuse the sub-schemas) ───────────────
const patientSchema = Joi.object({
  firstName: Joi.string().min(1).max(100).required(),
  lastName: Joi.string().min(1).max(200).required(),
  demographics: demographicsSchema.required(),
  address: addressSchema.required(),
});

const doctorSchema = Joi.object({
  firstName: Joi.string().min(1).max(100).required(),
  lastName: Joi.string().min(1).max(200).required(),
  registrationNumber: Joi.string().min(1).max(50).required(),
  specialization: Joi.string().min(1).max(100).required(),
  demographics: demographicsSchema.required(),
  address: addressSchema.required(),
});

// ── Tests conducted ──────────────────────────────────────
const testSchema = Joi.object({
  testName: Joi.string().min(1).max(200).required(),
  testCode: Joi.string().min(1).max(50).required(),
  conductedOn: Joi.date().iso().required(),
  result: Joi.string().allow('').max(2000).required(),
  status: Joi.string().valid('completed', 'pending', 'cancelled').required(),
  remarks: Joi.string().allow('').max(2000).optional(),
});

// ── Full payload schema ──────────────────────────────────
const medicalRecordSchema = Joi.object({
  patient: patientSchema.required(),
  doctor: doctorSchema.required(),
  testsConducted: Joi.array().items(testSchema).min(1).required(),
});

// ── Middleware that runs the validation ─────────────────
function validateMedicalRecord(req, res, next) {
  const { error } = medicalRecordSchema.validate(req.body, {
    abortEarly: false,   // report ALL problems, not just the first one
    allowUnknown: false, // reject fields that are not in the contract
  });

  if (error) {
    return res.status(400).json({
      success: false,
      message: 'Payload validation failed',
      errors: error.details.map((d) => ({
        field: d.path.join('.'),   // e.g. "patient.demographics.email"
        message: d.message,
      })),
    });
  }

  next(); // payload is valid → continue to the controller
}

module.exports = { validateMedicalRecord };
```

**Why `abortEarly: false`?** So the client gets **every** validation problem in one response instead of fixing them one at a time — a huge time-saver when testing.

---

## 10. Step 5 — The Controller (Handling the Request)

**`src/controllers/medicalRecords.controller.js`**

```js
// In a real project this is where you'd save to a database
// (MongoDB, PostgreSQL, etc.). For now we simulate it.

function createMedicalRecord(req, res, next) {
  try {
    const { patient, doctor, testsConducted } = req.body;

    // Simulated "saved" record with a generated ID
    const savedRecord = {
      recordId: `MR-${Date.now()}`,
      createdAt: new Date().toISOString(),
      patient: { name: `${patient.firstName} ${patient.lastName}` },
      doctor: {
        name: `Dr. ${doctor.firstName} ${doctor.lastName}`,
        registrationNumber: doctor.registrationNumber,
      },
      totalTests: testsConducted.length,
      tests: testsConducted.map((t) => ({
        testName: t.testName,
        status: t.status,
      })),
    };

    return res.status(201).json({
      success: true,
      message: 'Medical record created successfully',
      data: savedRecord,
    });
  } catch (err) {
    next(err); // pass unexpected errors to the central error handler
  }
}

module.exports = { createMedicalRecord };
```

---

## 11. Step 6 — Error Handling

**`src/middlewares/errorHandler.js`**

```js
// Central error handler — catches anything the routes/controllers miss
function errorHandler(err, req, res, next) {
  // Body larger than the configured limit (10mb)
  if (err.type === 'entity.too.large') {
    return res.status(413).json({
      success: false,
      message: 'Payload too large. Maximum allowed size is 10 MB.',
    });
  }

  // Malformed JSON in the request body
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({
      success: false,
      message: 'Invalid JSON in request body.',
    });
  }

  console.error('Unexpected error:', err);
  return res.status(500).json({
    success: false,
    message: 'Internal server error',
  });
}

module.exports = errorHandler;
```

---

## 12. Running & Testing the API

### Start the server

```bash
npm run dev        # development (auto-restart on save)
# or
npm start          # normal start
```

You should see: `✅ Medical Records API running at http://localhost:3000`

### Test with Postman

1. Method: **POST**
2. URL: `http://localhost:3000/api/medical-records`
3. Headers: `Content-Type: application/json`
4. Body → **raw → JSON** → paste the full example payload from [Section 3](#3-designing-the-payload-first)
5. Click **Send** → expect **201 Created**

### Test with curl

```bash
curl -X POST http://localhost:3000/api/medical-records \
  -H "Content-Type: application/json" \
  -d @payload.json
```

### What to test (QA checklist)

- [ ] ✅ Valid full payload → `201 Created`
- [ ] ❌ Missing `patient` section entirely → `400` with clear error
- [ ] ❌ `firstName` with 101 characters → `400` (max 100 rule)
- [ ] ❌ `lastName` with 201 characters → `400` (max 200 rule)
- [ ] ❌ Invalid `gender` value like `"abc"` → `400`
- [ ] ❌ Invalid `email` format → `400`
- [ ] ❌ Empty `testsConducted` array → `400` (min 1 test)
- [ ] ❌ Invalid `status` in a test like `"done"` → `400`
- [ ] ❌ Broken JSON (remove a comma) → `400 Invalid JSON`
- [ ] ❌ Payload bigger than 10 MB → `413 Payload too large`
- [ ] ✅ Extra unknown field like `"hacker": true` → `400` (unknown fields rejected)

---

## 13. API Response Formats

### ✅ Success — `201 Created`

```json
{
  "success": true,
  "message": "Medical record created successfully",
  "data": {
    "recordId": "MR-1752912000000",
    "createdAt": "2026-07-19T10:00:00.000Z",
    "patient": { "name": "Rahul Sharma" },
    "doctor": { "name": "Dr. Anita Deshmukh", "registrationNumber": "MH-MED-2015-45821" },
    "totalTests": 3,
    "tests": [
      { "testName": "ECG", "status": "completed" },
      { "testName": "Blood Pressure", "status": "completed" },
      { "testName": "Lipid Profile", "status": "pending" }
    ]
  }
}
```

### ❌ Validation failure — `400 Bad Request`

```json
{
  "success": false,
  "message": "Payload validation failed",
  "errors": [
    { "field": "patient.firstName", "message": "\"patient.firstName\" length must be less than or equal to 100 characters long" },
    { "field": "doctor.demographics.email", "message": "\"doctor.demographics.email\" must be a valid email" },
    { "field": "testsConducted.0.status", "message": "\"testsConducted[0].status\" must be one of [completed, pending, cancelled]" }
  ]
}
```

### ❌ Payload too large — `413`

```json
{
  "success": false,
  "message": "Payload too large. Maximum allowed size is 10 MB."
}
```

---

## 14. Next Steps / Future Enhancements

Once the basic API works, improve it step by step:

1. **Database** — save records in MongoDB (with Mongoose) or PostgreSQL instead of simulating; add `GET /api/medical-records/:id` to fetch a record.
2. **More endpoints** — `GET` (list/fetch), `PUT` (update), `DELETE` — a full CRUD.
3. **Authentication** — protect the API with a Bearer token / JWT so only authorized users can post records.
4. **Compression** — enable gzip (`compression` package) so large responses transfer faster.
5. **Logging** — add `morgan` for request logs; helps debugging.
6. **Environment config** — move PORT, DB URL, and payload limit into a `.env` file using `dotenv`.
7. **Automated testing** — this API pairs perfectly with the payload-testing automation described in [`docs/plan.md`](./plan.md) — every rule in the validation table (Section 3) becomes an automated edge-case test.

---

*Document created: 2026-07-19 — start from Section 4 and build one step at a time; the API will be working by the end of Section 12.*
