import jwt from 'jsonwebtoken'
import User from '../models/User.js'
import { ENVIRONMENT_DOCTOR_ID, isEnvironmentDoctorLoginEnabled } from '../utils/doctorCredentials.js'

export const SESSION_COOKIE = 'healthhub_session'
export const SESSION_DURATION_MS = 7 * 24 * 60 * 60 * 1000

const setCookie = (response, token) => {
  response.cookie(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: SESSION_DURATION_MS,
    path: '/'
  })
}

export const setSessionCookie = (response, user) => {
  const token = jwt.sign({ sub: user.id, role: user.role }, process.env.JWT_SECRET, { expiresIn: '7d' })
  setCookie(response, token)
}

export const setAdminSessionCookie = (response, email) => {
  const token = jwt.sign({ sub: 'admin', role: 'admin', email }, process.env.JWT_SECRET, { expiresIn: '7d' })
  setCookie(response, token)
}

export const setEnvironmentDoctorSessionCookie = (response, email) => {
  const token = jwt.sign({
    sub: ENVIRONMENT_DOCTOR_ID,
    role: 'doctor',
    email,
    doctorId: ENVIRONMENT_DOCTOR_ID,
    environmentDoctor: true
  }, process.env.JWT_SECRET, { expiresIn: '7d' })
  setCookie(response, token)
}

export const clearSessionCookie = (response) => {
  response.clearCookie(SESSION_COOKIE, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/'
  })
}

export const requireUser = async (request, response, next) => {
  const token = request.cookies[SESSION_COOKIE]
  if (!token) return response.status(401).json({ message: 'Please log in to continue.' })

  let claims
  try {
    claims = jwt.verify(token, process.env.JWT_SECRET)
  } catch {
    clearSessionCookie(response)
    return response.status(401).json({ message: 'Your session has expired. Please log in again.' })
  }

  if (claims.role === 'admin') {
    return response.status(403).json({ message: 'This action is not available to an admin account.' })
  }

  if (claims.environmentDoctor === true) {
    const email = typeof claims.email === 'string' ? claims.email : ''
    const enabled = isEnvironmentDoctorLoginEnabled({
      email,
      doctorEmail: process.env.DOCTOR_EMAIL,
      doctorPassword: process.env.DOCTOR_PASSWORD,
      nodeEnv: process.env.NODE_ENV
    })
    if (
      !enabled
      || claims.sub !== ENVIRONMENT_DOCTOR_ID
      || claims.doctorId !== ENVIRONMENT_DOCTOR_ID
      || claims.role !== 'doctor'
    ) {
      clearSessionCookie(response)
      return response.status(401).json({ message: 'Your configured doctor session is no longer available. Please log in again.' })
    }

    request.user = {
      id: ENVIRONMENT_DOCTOR_ID,
      _id: ENVIRONMENT_DOCTOR_ID,
      name: 'Doctor',
      email,
      role: 'doctor',
      doctorId: ENVIRONMENT_DOCTOR_ID,
      environmentDoctor: true,
      isActive: true,
      emailVerifiedAt: new Date()
    }
    return next()
  }

  const user = await User.findById(claims.sub).select('name email role doctorId isActive emailVerifiedAt').lean()
  if (!user || user.isActive === false) {
    clearSessionCookie(response)
    return response.status(401).json({ message: 'Your account could not be found. Please log in again.' })
  }

  request.user = user
  return next()
}

export const requirePatient = (request, response, next) => {
  if (request.user?.role !== 'patient') {
    return response.status(403).json({ message: 'A patient account is required for this action.' })
  }
  return next()
}

export const requireDoctor = (request, response, next) => {
  if (request.user?.role !== 'doctor' || !request.user.doctorId) {
    return response.status(403).json({ message: 'An active doctor account is required for this action.' })
  }
  return next()
}

export const requireAdmin = (request, response, next) => {
  const token = request.cookies[SESSION_COOKIE]
  if (!token) return response.status(401).json({ message: 'Please log in as an admin to continue.' })

  let claims
  try {
    claims = jwt.verify(token, process.env.JWT_SECRET)
  } catch {
    clearSessionCookie(response)
    return response.status(401).json({ message: 'Your session has expired. Please log in again.' })
  }

  const configuredAdminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase()
  if (
    claims.role !== 'admin'
    || claims.sub !== 'admin'
    || typeof claims.email !== 'string'
    || !configuredAdminEmail
    || claims.email !== configuredAdminEmail
  ) {
    return response.status(403).json({ message: 'An admin account is required for this action.' })
  }

  request.admin = { email: claims.email }
  return next()
}

export const toPublicUser = (user) => ({
  id: user.id || user._id.toString(),
  name: user.name,
  email: user.email,
  role: user.role,
  ...(user.doctorId ? { doctorId: user.doctorId } : {})
})
