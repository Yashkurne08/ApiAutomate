# Folder Structure — Medical Records API

> **Reference:** This document is based on [`docs/CreateapiPlan.md`](./CreateapiPlan.md). It explains **how the project folders should be organized**, **what goes inside each folder**, and **what code each file contains** — in simple words, so anyone can look at the project and immediately know where everything lives.

---

## 1. The Complete Folder Structure

```
medical-records-api/                  ← Root folder of the project
│
├── package.json                      ← Project details + installed packages + run scripts
├── node_modules/                     ← Auto-created by npm (never edit, never commit)
│
└── src/                              ← ALL our source code lives here
    │
    ├── server.js                     ← Entry point — starts the server
    ├── app.js                        ← Express app setup (middleware + routes wiring)
    │
    ├── routes/                       ← URL definitions (which URL → which logic)
    │   └── medicalRecords.routes.js
    │
    ├── controllers/                  ← The actual request-handling logic
    │   └── medicalRecords.controller.js
    │
    ├── validations/                  ← Payload rules (what a valid request looks like)
    │   └── medicalRecords.validation.js
    │
    └── middlewares/                  ← Code that runs between request and response
        └── errorHandler.js
```

---

## 2. The Golden Rule of This Structure

**Every file has exactly ONE job.**

| Folder/File | Its one job | It should NEVER do |
|---|---|---|
| `routes/` | Map URLs to functions | Contain logic or validation rules |
| `validations/` | Check if incoming data is correct | Handle requests or send responses (except validation errors) |
| `controllers/` | Process the request and send the response | Define URLs or validation rules |
| `middlewares/` | Handle cross-cutting concerns (errors, etc.) | Contain business logic |

**Why?** When something breaks, you instantly know where to look:
- Wrong URL / 404? → `routes/`
- Payload accepted when it shouldn't be? → `validations/`
- Wrong response data? → `controllers/`
- Server crashing on errors? → `middlewares/`

---

## 3. What Each File Contains (File by File)

### 📄 `package.json` (root)

**What it is:** The project's identity card. Auto-created by `npm init -y`.

**What it contains:**
- Project name and version
- **`dependencies`** — packages the app needs to run: `express` (web framework), `joi` (validation)
- **`devDependencies`** — packages only for development: `nodemon` (auto-restart on save)
- **`scripts`** — shortcut commands:

```json
"scripts": {
  "start": "node src/server.js",     ← run normally: npm start
  "dev": "nodemon src/server.js"     ← run in dev mode: npm run dev
}
```

---

### 📁 `node_modules/` (root)

**What it is:** Where npm downloads all installed packages.

**Rules:**
- ❌ Never edit anything inside it.
- ❌ Never commit it to git (add `node_modules/` to `.gitignore`).
- ✅ If deleted, recreate it anytime with `npm install`.

---

### 📄 `src/server.js` — The Entry Point

**Its one job:** Start the server. Nothing else.

**Code structure inside:**

```
1. Import the configured app from app.js
2. Decide the port (from environment variable, or default 3000)
3. app.listen(PORT) → server starts
4. Print a "server running" message
```

**Simple rule:** This file stays tiny (5–10 lines). If you're adding logic here, it belongs somewhere else.

---

### 📄 `src/app.js` — The Express App Setup

**Its one job:** Build and configure the Express application — plug all the pieces together.

**Code structure inside (order matters!):**

```
1. Imports          → express, routes files, error handler
2. Create app       → const app = express()
3. Middleware       → app.use(express.json({ limit: '10mb' }))
                      ⚠️ This line is what allows LARGE payloads
                      (default limit is only 100 KB)
4. Routes           → app.use('/api/medical-records', medicalRecordsRoutes)
                      → app.get('/health', ...)  (quick "is server up?" check)
5. Error handler    → app.use(errorHandler)
                      ⚠️ MUST be registered LAST
6. Export           → module.exports = app  (so server.js can use it)
```

**Why separate from `server.js`?** So the app can be imported into automated tests later without actually starting a server.

---

### 📁 `src/routes/` — URL Definitions

#### 📄 `medicalRecords.routes.js`

**Its one job:** Declare which URL + HTTP method triggers which functions.

**Code structure inside:**

```
1. Imports  → express.Router(), controller function, validation middleware
2. Route    → router.post('/', validateMedicalRecord, createMedicalRecord)
                              └── runs 1st            └── runs 2nd (only if valid)
3. Export   → module.exports = router
```

**Key idea — the middleware chain:** For `POST /api/medical-records`, the request flows:

```
Request → validateMedicalRecord → createMedicalRecord → Response
              (validations/)          (controllers/)
          fails? → 400 sent here, controller never runs
```

**When the project grows:** one route file per resource — e.g., `patients.routes.js`, `doctors.routes.js` — each registered in `app.js`.

---

### 📁 `src/validations/` — Payload Rules

#### 📄 `medicalRecords.validation.js`

**Its one job:** Define what a *valid* payload looks like (using Joi) and reject bad requests with a clear `400` error.

**Code structure inside (bottom-up — small pieces first, then combine):**

```
1. Import Joi
2. Reusable sub-schemas (defined ONCE, used for BOTH patient & doctor):
     - addressSchema        → line1, city, state, postalCode, country...
     - demographicsSchema   → dateOfBirth, gender, phone, email...
3. Person schemas (reuse the sub-schemas):
     - patientSchema        → firstName (max 100), lastName (max 200),
                              demographics, address
     - doctorSchema         → same + registrationNumber, specialization
4. testSchema               → testName, testCode, conductedOn, status...
5. medicalRecordSchema      → combines everything:
                              { patient, doctor, testsConducted[] }
6. validateMedicalRecord()  → the middleware function:
     - validates req.body against medicalRecordSchema
     - abortEarly: false    → reports ALL errors at once, not just the first
     - allowUnknown: false  → rejects extra/unknown fields
     - invalid? → respond 400 with a list of { field, message }
     - valid?   → call next() so the controller runs
7. Export the middleware
```

**Simple rule:** Any question like *"should this field be required?"* or *"what's the max length?"* is answered **only** in this file.

---

### 📁 `src/controllers/` — Request Handling Logic

#### 📄 `medicalRecords.controller.js`

**Its one job:** Do the actual work once the payload is already validated, and send the response.

**Code structure inside:**

```
1. createMedicalRecord(req, res, next):
     - try {
         a. Read data      → const { patient, doctor, testsConducted } = req.body
         b. Process/save   → currently simulated (generates recordId);
                             later this becomes a real database save
         c. Respond        → res.status(201).json({ success, message, data })
       }
     - catch (err) { next(err) }   → unexpected errors go to errorHandler
2. Export the function
```

**Simple rule:** The controller can **trust** the data completely — validation already happened in the route chain. No re-checking fields here.

**When the project grows:** add more functions in the same file (`getMedicalRecord`, `updateMedicalRecord`, `deleteMedicalRecord`) and wire them to new routes.

---

### 📁 `src/middlewares/` — Cross-Cutting Concerns

#### 📄 `errorHandler.js`

**Its one job:** Be the safety net — catch every error that wasn't handled anywhere else and send a clean JSON response (never a crash, never an ugly HTML error page).

**Code structure inside:**

```
1. errorHandler(err, req, res, next)   ← note: FOUR parameters
                                          (that's how Express knows it's an error handler)
2. Check known error types:
     - err.type === 'entity.too.large'   → 413 "Payload too large (max 10 MB)"
     - err.type === 'entity.parse.failed' → 400 "Invalid JSON in request body"
3. Anything else (unexpected):
     - log it to the console
     - respond 500 "Internal server error"
4. Export the function
```

**Remember:** It only works because `app.js` registers it **last** (`app.use(errorHandler)` after all routes).

---

## 4. How a Request Travels Through the Structure

Putting it all together — one `POST /api/medical-records` request:

```
  Postman sends large JSON payload
        │
        ▼
  server.js          (server is listening on port 3000)
        │
        ▼
  app.js             express.json({limit:'10mb'}) parses the body
        │              ├─ body > 10MB?  → errorHandler → 413
        │              └─ broken JSON?  → errorHandler → 400
        ▼
  routes/medicalRecords.routes.js   matches POST '/'
        │
        ▼
  validations/medicalRecords.validation.js   checks every rule
        │              └─ invalid? → 400 with list of field errors (STOPS here)
        ▼
  controllers/medicalRecords.controller.js   processes the record
        │              └─ unexpected crash? → errorHandler → 500
        ▼
  201 Created response back to Postman ✅
```

---

## 5. Quick Reference Table

| Path | Type | One-line purpose |
|---|---|---|
| `package.json` | file | Package list + `npm start` / `npm run dev` scripts |
| `node_modules/` | folder | Installed packages (auto-generated, don't touch) |
| `src/server.js` | file | Starts the server on port 3000 |
| `src/app.js` | file | Wires middleware + routes + error handler together |
| `src/routes/medicalRecords.routes.js` | file | Maps `POST /api/medical-records` → validation → controller |
| `src/validations/medicalRecords.validation.js` | file | All Joi payload rules + validation middleware |
| `src/controllers/medicalRecords.controller.js` | file | Handles the valid request, sends 201 response |
| `src/middlewares/errorHandler.js` | file | Catches all errors → clean 400/413/500 JSON responses |

---

## 6. Rules to Keep the Structure Clean (as the project grows)

1. **New resource (e.g., appointments)?** Create the same trio: `appointments.routes.js` + `appointments.validation.js` + `appointments.controller.js`, then register the route in `app.js`.
2. **Database later?** Add a new folder `src/models/` (schemas) and optionally `src/services/` (DB logic), so controllers still stay thin.
3. **Config values (port, limits, DB URL)?** Add a `.env` file at root + `src/config/` folder — never hardcode secrets in code.
4. **One file getting huge?** That's the signal it's doing more than one job — split it following the same folder logic.

---

*Based on `docs/CreateapiPlan.md` — read that file for the full code of each file described here.*
