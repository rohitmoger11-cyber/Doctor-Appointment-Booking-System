import assert from 'node:assert/strict'
import test from 'node:test'
import {
  isEnvironmentDoctorLoginEnabled,
  isValidConfiguredDoctorPassword
} from '../src/utils/doctorCredentials.js'

test('requires a 12-character configured doctor password that fits bcrypt limits', () => {
  assert.equal(isValidConfiguredDoctorPassword('too-short'), false)
  assert.equal(isValidConfiguredDoctorPassword('a'.repeat(11)), false)
  assert.equal(isValidConfiguredDoctorPassword('a'.repeat(12)), true)
  assert.equal(isValidConfiguredDoctorPassword('a'.repeat(73)), false)
  assert.equal(isValidConfiguredDoctorPassword('replace-with-a-secret'), false)
})

test('enables the env doctor login only for the matching development identity', () => {
  const credentials = {
    email: 'doctor@example.org',
    doctorEmail: ' Doctor@example.org ',
    doctorPassword: 'a'.repeat(12),
    nodeEnv: 'development'
  }

  assert.equal(isEnvironmentDoctorLoginEnabled(credentials), true)
  assert.equal(isEnvironmentDoctorLoginEnabled({ ...credentials, nodeEnv: 'production' }), false)
  assert.equal(isEnvironmentDoctorLoginEnabled({ ...credentials, email: 'other@example.org' }), false)
})
