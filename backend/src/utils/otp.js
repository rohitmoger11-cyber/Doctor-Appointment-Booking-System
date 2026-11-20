import { createHmac, randomInt, timingSafeEqual } from 'node:crypto'

export const generateOtp = () => String(randomInt(100000, 1000000))

export const hashOtp = (email, otp, secret = process.env.OTP_HASH_SECRET) => {
  if (!secret) throw new Error('OTP_HASH_SECRET is not configured.')
  return createHmac('sha256', secret).update(`${email}:${otp}`).digest('hex')
}

export const verifyOtp = (email, otp, expectedHash, secret = process.env.OTP_HASH_SECRET) => {
  const actual = Buffer.from(hashOtp(email, otp, secret), 'hex')
  const expected = Buffer.from(expectedHash, 'hex')
  return actual.length === expected.length && timingSafeEqual(actual, expected)
}
