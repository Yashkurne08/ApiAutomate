/**
 * STEP 1 of the flow (docs/plan.md, Section 4 — Test Case Generation Strategy)
 *
 * For every field listed in config.json, this file generates the edge-case
 * variations automatically — the same variations a QA engineer would type
 * into Postman by hand, one by one.
 *
 * Each generated test case is a small object:
 *   {
 *     field:    "patient.firstName"          → which field is being tested
 *     name:     "101 characters (above limit)" → human-readable test case name
 *     action:   "set" or "remove"            → change the value, or delete the key
 *     value:    the value to put in the payload (only used when action = "set")
 *     expected: "accept" or "reject"         → what the API SHOULD do
 *   }
 */

// ── Variations for a TEXT field with a length limit (e.g. firstName ≤ 100) ──
function generateTextFieldCases(field) {
  const { maxLength, required } = field.rules;
  const farAbove = Math.max(500, maxLength * 2);

  return [
    { name: `${maxLength - 1} characters (just below limit)`, action: 'set', value: 'a'.repeat(maxLength - 1), expected: 'accept' },
    { name: `${maxLength} characters (exactly at limit)`,     action: 'set', value: 'a'.repeat(maxLength),     expected: 'accept' },
    { name: `${maxLength + 1} characters (just above limit)`, action: 'set', value: 'a'.repeat(maxLength + 1), expected: 'reject' },
    { name: `${farAbove} characters (far above limit)`,       action: 'set', value: 'a'.repeat(farAbove),      expected: 'reject' },
    { name: 'empty string',                                   action: 'set', value: '',      expected: required ? 'reject' : 'accept' },
    { name: 'field missing (key removed from payload)',       action: 'remove',              expected: required ? 'reject' : 'accept' },
    { name: 'null value',                                     action: 'set', value: null,    expected: 'reject' },
    { name: 'whitespace only',                                action: 'set', value: '   ',   expected: 'reject' },
    { name: 'special characters',                             action: 'set', value: '@#$%^&*', expected: 'accept' },
    { name: 'numbers in text',                                action: 'set', value: 'John123', expected: 'accept' },
  ].map((c) => ({ ...c, field: field.path }));
}

// ── Variations for an ENUM field (e.g. gender: male / female / other) ──
function generateEnumFieldCases(field) {
  const { allowedValues, required } = field.rules;

  const cases = [
    // Every valid value should be accepted
    ...allowedValues.map((v) => ({
      name: `valid value "${v}"`, action: 'set', value: v, expected: 'accept',
    })),
    { name: 'invalid value "abc"',                      action: 'set', value: 'abc', expected: 'reject' },
    { name: `wrong case "${allowedValues[0].toUpperCase()}"`, action: 'set', value: allowedValues[0].toUpperCase(), expected: 'reject' },
    { name: 'empty string',                             action: 'set', value: '',   expected: required ? 'reject' : 'accept' },
    { name: 'field missing (key removed from payload)', action: 'remove',           expected: required ? 'reject' : 'accept' },
    { name: 'null value',                               action: 'set', value: null, expected: 'reject' },
  ];

  return cases.map((c) => ({ ...c, field: field.path }));
}

// ── Main function: generate cases for ALL fields in config.json ──
function generateTestCases(config) {
  const allCases = [];

  for (const field of config.fieldsToTest) {
    if (field.type === 'text') {
      allCases.push(...generateTextFieldCases(field));
    } else if (field.type === 'enum') {
      allCases.push(...generateEnumFieldCases(field));
    } else {
      console.warn(`⚠️  Unknown field type "${field.type}" for ${field.path} — skipped`);
    }
  }

  return allCases;
}

module.exports = { generateTestCases };
