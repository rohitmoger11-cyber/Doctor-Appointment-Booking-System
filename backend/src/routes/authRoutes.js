import { Router } from 'express'
import bcrypt from 'bcryptjs'
import rateLimit from 'express-rate-limit'
import DoctorProfile from '../models/DoctorProfile.js'
import EmailOtp from '../models/EmailOtp.js'
import User from '../models/User.js'
import { sendVerificationEmail } from '../services/emailService.js'
import {
  ENVIRONMENT_DOCTOR_ID,
  isEnvironmentDoctorLoginEnabled,
  isValidConfiguredDoctorPassword
} from '../utils/doctorCredentials.js'
import { generateOtp, hashOtp, verifyOtp } from '../utils/otp.js'
import {
  clearSessionCookie,
  requireUser,
  setAdminSessionCookie,
  setEnvironmentDoctorSessionCookie,
  setSessionCookie,
  toPublicUser
} from '../middleware/requireUser.js'

const router = Router()
const otpLifetimeMs = 10 * 60 * 1000
const resendCooldownMs = 60 * 1000
const maxOtpAttempts = 5

const createLimiter = (max, message) => rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: max,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { message }
})

const requestOtpLimiter = createLimiter(5, 'Too many verification requests. Please try again later.')
const verifyOtpLimiter = createLimiter(10, 'Too many verification attempts. Please try again later.')
const loginLimiter = createLimiter(10, 'Too many login attempts. Please try again later.')
let adminPasswordHash
let configuredDoctorPasswordHash

const verifyAdminCredentials = async ({ email, password }, response) => {
  const adminEmail = normalizeEmail(process.env.ADMIN_EMAIL)
  if (
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(adminEmail)
    || !process.env.ADMIN_PASSWORD
    || process.env.ADMIN_PASSWORD.length < 12
    || /example\.com|replace-with/i.test(adminEmail)
    || /replace-with/i.test(process.env.ADMIN_PASSWORD)
  ) {
    throw new RequestError(503, 'Admin login is not configured. Set ADMIN_EMAIL and a 12-character-or-longer ADMIN_PASSWORD in backend/.env.')
  }
  if (email !== adminEmail) throw new RequestError(401, 'Email or password is incorrect.')
  if (!adminPasswordHash) adminPasswordHash = await bcrypt.hash(process.env.ADMIN_PASSWORD, 12)
  if (!(await bcrypt.compare(password, adminPasswordHash))) {
    throw new RequestError(401, 'Email or password is incorrect.')
  }

  setAdminSessionCookie(response, adminEmail)
  return { id: 'admin', name: 'Administrator', email: adminEmail, role: 'admin' }
}

class RequestError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

const normalizeEmail = (email) => (
  typeof email === 'string' ? email.trim().toLowerCase() : ''
)

const validateCredentials = ({ name, email, password }) => {
  const normalizedEmail = normalizeEmail(email)
  if (typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 100) {
    throw new RequestError(400, 'Enter a name between 2 and 100 characters.')
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail) || normalizedEmail.length > 254) {
    throw new RequestError(400, 'Enter a valid email address.')
  }
  if (typeof password !== 'string' || password.length < 8 || Buffer.byteLength(password, 'utf8') > 72) {
    throw new RequestError(400, 'Password must be at least 8 characters and no more than 72 bytes.')
  }
  return { name: name.trim(), email: normalizedEmail, password }
}

const getResendDelay = (lastSentAt) => Math.max(0, resendCooldownMs - (Date.now() - lastSentAt.getTime()))

const sendOtpOrFail = async (challenge, otp) => {
  try {
    await sendVerificationEmail({ name: challenge.name, email: challenge.email, otp })
  } catch (error) {
    await EmailOtp.deleteOne({ _id: challenge._id, otpHash: challenge.otpHash })
    if (error.status !== 503) console.error('OTP email delivery failed:', error)
    throw new RequestError(error.status || 503, error.status === 503
      ? error.message
      : 'Unable to send the verification email. Check SMTP settings and try again.')
  }
}

router.post('/register/request-otp', requestOtpLimiter, async (request, response) => {
  const credentials = validateCredentials(request.body || {})
  if (await User.exists({ email: credentials.email })) {
    throw new RequestError(409, 'An account with this email already exists. Please log in.')
  }

  const existingChallenge = await EmailOtp.findOne({ email: credentials.email })
  if (existingChallenge && getResendDelay(existingChallenge.lastSentAt) > 0) {
    response.set('Retry-After', String(Math.ceil(getResendDelay(existingChallenge.lastSentAt) / 1000)))
    throw new RequestError(429, 'Please wait a minute before requesting another code.')
  }

  const now = new Date()
  const otp = generateOtp()
  const challengeData = {
    name: credentials.name,
    email: credentials.email,
    passwordHash: await bcrypt.hash(credentials.password, 12),
    otpHash: hashOtp(credentials.email, otp),
    attempts: 0,
    lastSentAt: now,
    expiresAt: new Date(now.getTime() + otpLifetimeMs)
  }
  const challenge = await EmailOtp.findOneAndUpdate(
    { email: credentials.email },
    { $set: challengeData },
    { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }
  )

  await sendOtpOrFail(challenge, otp)
  return response.status(202).json({ message: 'If this address can be registered, a verification code has been sent.' })
})

router.post('/register/resend-otp', requestOtpLimiter, async (request, response) => {
  const email = normalizeEmail(request.body?.email)
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
    throw new RequestError(400, 'Enter a valid email address.')
  }

  if (await User.exists({ email })) {
    throw new RequestError(409, 'An account with this email already exists. Please log in.')
  }

  const challenge = await EmailOtp.findOne({ email }).select('+passwordHash +otpHash')
  if (!challenge || challenge.expiresAt <= new Date()) {
    if (challenge) await EmailOtp.deleteOne({ _id: challenge._id })
    throw new RequestError(400, 'Your signup request expired. Please start again.')
  }

  const delay = getResendDelay(challenge.lastSentAt)
  if (delay > 0) {
    response.set('Retry-After', String(Math.ceil(delay / 1000)))
    throw new RequestError(429, 'Please wait before requesting another code.')
  }

  const otp = generateOtp()
  challenge.otpHash = hashOtp(email, otp)
  challenge.attempts = 0
  challenge.lastSentAt = new Date()
  challenge.expiresAt = new Date(Date.now() + otpLifetimeMs)
  await challenge.save()
  await sendOtpOrFail(challenge, otp)

  return response.status(202).json({ message: 'A new verification code has been sent.' })
})

router.post('/register/verify-otp', verifyOtpLimiter, async (request, response) => {
  const email = normalizeEmail(request.body?.email)
  const otp = typeof request.body?.otp === 'string' ? request.body.otp.trim() : ''
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !/^\d{6}$/.test(otp)) {
    throw new RequestError(400, 'Enter a valid email and 6-digit verification code.')
  }

  const challenge = await EmailOtp.findOne({ email }).select('+passwordHash +otpHash')
  if (!challenge || challenge.expiresAt <= new Date()) {
    if (challenge) await EmailOtp.deleteOne({ _id: challenge._id })
    throw new RequestError(400, 'Your verification code expired. Please request a new one.')
  }
  if (challenge.attempts >= maxOtpAttempts) {
    await EmailOtp.deleteOne({ _id: challenge._id })
    throw new RequestError(429, 'Too many incorrect codes. Please start signup again.')
  }
  if (!verifyOtp(email, otp, challenge.otpHash)) {
    challenge.attempts += 1
    await challenge.save()
    if (challenge.attempts >= maxOtpAttempts) {
      await EmailOtp.deleteOne({ _id: challenge._id })
      throw new RequestError(429, 'Too many incorrect codes. Please start signup again.')
    }
    throw new RequestError(400, 'That verification code is incorrect.')
  }

  try {
    const user = await User.create({
      name: challenge.name,
      email: challenge.email,
      passwordHash: challenge.passwordHash,
      role: 'patient',
      emailVerifiedAt: new Date()
    })
    await EmailOtp.deleteOne({ _id: challenge._id })
    setSessionCookie(response, user)
    return response.status(201).json({ user: toPublicUser(user) })
  } catch (error) {
    if (error.code === 11000) {
      await EmailOtp.deleteOne({ _id: challenge._id })
      throw new RequestError(409, 'An account with this email already exists. Please log in.')
    }
    throw error
  }
})

router.post('/login', loginLimiter, async (request, response) => {
  const email = normalizeEmail(request.body?.email)
  const password = typeof request.body?.password === 'string' ? request.body.password : ''
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !password) {
    throw new RequestError(400, 'Enter a valid email and password.')
  }

  const adminEmail = normalizeEmail(process.env.ADMIN_EMAIL)
  if (adminEmail && email === adminEmail) {
    return response.json({ user: await verifyAdminCredentials({ email, password }, response) })
  }

  const configuredDoctorEmail = normalizeEmail(process.env.DOCTOR_EMAIL)
  const configuredDoctorPassword = process.env.DOCTOR_PASSWORD
  const user = await User.findOne({ email }).select('+passwordHash')

  if (!user) {
    const environmentDoctorLoginEnabled = isEnvironmentDoctorLoginEnabled({
      email,
      doctorEmail: configuredDoctorEmail,
      doctorPassword: configuredDoctorPassword,
      nodeEnv: process.env.NODE_ENV
    })
    if (!environmentDoctorLoginEnabled) {
      throw new RequestError(401, 'Email or password is incorrect.')
    }

    if (!configuredDoctorPasswordHash) {
      configuredDoctorPasswordHash = await bcrypt.hash(configuredDoctorPassword, 12)
    }
    if (!(await bcrypt.compare(password, configuredDoctorPasswordHash))) {
      throw new RequestError(401, 'Email or password is incorrect.')
    }

    const environmentDoctor = {
      id: ENVIRONMENT_DOCTOR_ID,
      name: 'Doctor',
      email,
      role: 'doctor',
      doctorId: ENVIRONMENT_DOCTOR_ID
    }
    setEnvironmentDoctorSessionCookie(response, email)
    return response.json({ user: environmentDoctor })
  }

  if (user.isActive === false) {
    throw new RequestError(401, 'Email or password is incorrect.')
  }
  const accountPasswordMatches = await bcrypt.compare(password, user.passwordHash)
  let configuredDoctorPasswordMatches = false

  if (
    user.role === 'doctor'
    && email === configuredDoctorEmail
    && isValidConfiguredDoctorPassword(configuredDoctorPassword)
  ) {
    if (!configuredDoctorPasswordHash) {
      configuredDoctorPasswordHash = await bcrypt.hash(configuredDoctorPassword, 12)
    }

    const activeProfile = user.doctorId
      ? await DoctorProfile.exists({
        doctorId: user.doctorId,
        userId: user._id,
        email,
        isActive: true
      })
      : null
    if (activeProfile) {
      configuredDoctorPasswordMatches = await bcrypt.compare(password, configuredDoctorPasswordHash)
    }
  }

  if (!accountPasswordMatches && !configuredDoctorPasswordMatches) {
    if (
      user.role === 'doctor'
      && email === configuredDoctorEmail
      && !isValidConfiguredDoctorPassword(configuredDoctorPassword)
    ) {
      throw new RequestError(503, 'DOCTOR_PASSWORD must be a unique password of at least 12 characters and no more than 72 bytes.')
    }
    throw new RequestError(401, 'Email or password is incorrect.')
  }
  if (!user.emailVerifiedAt) throw new RequestError(403, 'Verify your email address before logging in.')

  setSessionCookie(response, user)
  return response.json({ user: toPublicUser(user) })
})

router.post('/admin/login', loginLimiter, async (request, response) => {
  const email = normalizeEmail(request.body?.email)
  const password = typeof request.body?.password === 'string' ? request.body.password : ''
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !password) {
    throw new RequestError(400, 'Enter a valid email and password.')
  }
  return response.json({ user: await verifyAdminCredentials({ email, password }, response) })
})

router.get('/me', requireUser, (request, response) => response.json({ user: toPublicUser(request.user) }))

router.post('/logout', (_request, response) => {
  clearSessionCookie(response)
  return response.status(204).end()
})

export default router
