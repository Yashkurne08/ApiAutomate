const express = require('express');
const router = express.Router();

const { createMedicalRecord } = require('../controllers/medicalRecords.controller');
const { validateMedicalRecord } = require('../validations/medicalRecords.validation');

// POST /api/medical-records
// 1. validateMedicalRecord runs first (checks the payload)
// 2. createMedicalRecord runs only if validation passes
router.post('/', validateMedicalRecord, createMedicalRecord);

module.exports = router;
