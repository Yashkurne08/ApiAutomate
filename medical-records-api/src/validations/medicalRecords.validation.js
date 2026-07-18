const Joi = require('joi');

// ── Reusable sub-schemas (shared by both patient and doctor) ─────────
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

// ── Person schemas (reuse the sub-schemas) ───────────────────────────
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

// ── Tests conducted by the doctor ────────────────────────────────────
const testSchema = Joi.object({
  testName: Joi.string().min(1).max(200).required(),
  testCode: Joi.string().min(1).max(50).required(),
  conductedOn: Joi.date().iso().required(),
  result: Joi.string().allow('').max(2000).required(),
  status: Joi.string().valid('completed', 'pending', 'cancelled').required(),
  remarks: Joi.string().allow('').max(2000).optional(),
});

// ── Full payload schema ──────────────────────────────────────────────
const medicalRecordSchema = Joi.object({
  patient: patientSchema.required(),
  doctor: doctorSchema.required(),
  testsConducted: Joi.array().items(testSchema).min(1).required(),
});

// ── Middleware that runs the validation ──────────────────────────────
function validateMedicalRecord(req, res, next) {
  const { error } = medicalRecordSchema.validate(req.body, {
    abortEarly: false, // report ALL problems, not just the first one
    allowUnknown: false, // reject fields that are not in the contract
  });

  if (error) {
    return res.status(400).json({
      success: false,
      message: 'Payload validation failed',
      errors: error.details.map((d) => ({
        field: d.path.join('.'), // e.g. "patient.demographics.email"
        message: d.message,
      })),
    });
  }

  next(); // payload is valid → continue to the controller
}

module.exports = { validateMedicalRecord };
