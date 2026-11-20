import assert from 'node:assert/strict'
import test from 'node:test'
import { generateOtp, hashOtp, verifyOtp } from '../src/utils/otp.js'

test('generates a six-digit numeric verification code', () => {
  assert.match(generateOtp(), /^\d{6}$/)
})

test('verifies a code only for its matching email and secret', () => {
  const hash = hashOtp('person@example.com', '123456', 'test-secret')
  assert.equal(verifyOtp('person@example.com', '123456', hash, 'test-secret'), true)
  assert.equal(verifyOtp('other@example.com', '123456', hash, 'test-secret'), false)
  assert.equal(verifyOtp('person@example.com', '654321', hash, 'test-secret'), false)
})
