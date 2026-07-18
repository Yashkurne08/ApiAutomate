const express = require('express');
const medicalRecordsRoutes = require('./routes/medicalRecords.routes');
const errorHandler = require('./middlewares/errorHandler');

const app = express();

// ── Middleware ──────────────────────────────────────────
// Parse JSON bodies. The "limit" option is what allows LARGE payloads
// (Express default is only 100 KB).
app.use(express.json({ limit: '10mb' }));

// ── Routes ──────────────────────────────────────────────
app.use('/api/medical-records', medicalRecordsRoutes);

// Health check — quick way to verify the server is up
app.get('/health', (req, res) => res.json({ status: 'ok' }));

// ── Error handling (must be registered last) ────────────
app.use(errorHandler);

module.exports = app;
