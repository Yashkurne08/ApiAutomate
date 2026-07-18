// In a real project this is where you'd save to a database
// (MongoDB, PostgreSQL, etc.). For now we simulate the save.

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
