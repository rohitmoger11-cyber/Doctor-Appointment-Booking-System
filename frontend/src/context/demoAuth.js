import axios from 'axios'

const USERS_KEY = 'healthhub_demo_users'
const SESSION_KEY = 'healthhub_demo_session'
const TOKEN_KEY = 'healthhub_user_token'
export const AUTH_CHANGE_EVENT = 'healthhub:auth-change'
const backendUrl = (import.meta.env.VITE_BACKEND_URL || 'http://localhost:4000').replace(/\/+$/, '')

export const getPatientToken = () => localStorage.getItem(TOKEN_KEY) || ''

const saveBackendSession = ({ token, name, email, photo }) => {
  const user = { name, email, photo, role: 'patient', authSource: 'backend' }
  localStorage.setItem(TOKEN_KEY, token)
  localStorage.setItem(SESSION_KEY, JSON.stringify(user))
  window.dispatchEvent(new Event(AUTH_CHANGE_EVENT))
  return user
}

const requestPatientProfile = async (token) => {
  try {
    const { data } = await axios.get(`${backendUrl}/api/user/get-profile`, {
      headers: { token }
    })
    if (!data.success || !data.user) {
      throw new Error(data.message || 'Unable to load your account profile.')
    }
    return data.user
  } catch (error) {
    throw new Error(
      error.response?.data?.message || error.message || 'Unable to load your account profile.',
      { cause: error }
    )
  }
}

const requestPatientAuth = async (endpoint, payload) => {
  try {
    const { data } = await axios.post(`${backendUrl}/api/user/${endpoint}`, payload)
    if (!data.success || !data.token) {
      throw new Error(data.message || 'Authentication failed. Please try again.')
    }
    return data.token
  } catch (error) {
    throw new Error(
      error.response?.data?.message || error.message || 'Unable to connect to the server.',
      { cause: error }
    )
  }
}

const requestPatientRegistration = async (endpoint, payload) => {
  try {
    const { data } = await axios.post(`${backendUrl}/api/user/${endpoint}`, payload)
    if (!data.success) {
      const error = new Error(data.message || 'Unable to verify your email. Please try again.')
      error.retryAfterSeconds = data.retryAfterSeconds
      throw error
    }
    return data
  } catch (error) {
    const requestError = new Error(
      error.response?.data?.message || error.message || 'Unable to connect to the server. Please try again.',
      { cause: error }
    )
    requestError.retryAfterSeconds = error.response?.data?.retryAfterSeconds ?? error.retryAfterSeconds
    throw requestError
  }
}

export const requestPatientRegistrationOtp = async (name, email, password) => {
  const normalizedName = name.trim()
  const normalizedEmail = email.trim().toLowerCase()
  return requestPatientRegistration('register', {
    name: normalizedName,
    email: normalizedEmail,
    password
  })
}

export const resendPatientRegistrationOtp = async (email) => {
  const normalizedEmail = email.trim().toLowerCase()
  return requestPatientRegistration('resend-otp', { email: normalizedEmail })
}

export const verifyPatientRegistrationOtp = async (email, otp) => {
  const normalizedEmail = email.trim().toLowerCase()
  const { token, user } = await requestPatientRegistration('verify-otp', { email: normalizedEmail, otp })
  if (!token || !user) throw new Error('Verification succeeded but account details were not returned.')

  return saveBackendSession({
    token,
    name: user.name || normalizedEmail.split('@')[0],
    email: user.email || normalizedEmail,
    photo: user.image || ''
  })
}

export const loginPatientAccount = async (email, password) => {
  const normalizedEmail = email.trim().toLowerCase()
  const token = await requestPatientAuth('login', {
    email: normalizedEmail,
    password
  })
  const profile = await requestPatientProfile(token)

  return saveBackendSession({
    token,
    name: profile.name || normalizedEmail.split('@')[0],
    email: profile.email || normalizedEmail,
    photo: profile.image || ''
  })
}

const readUsers = () => {
  try {
    const users = JSON.parse(localStorage.getItem(USERS_KEY) || '[]')
    if (!Array.isArray(users)) return []
    const savedUsers = users.filter((user) => user.authSource !== 'demo')
    if (savedUsers.length !== users.length) {
      localStorage.setItem(USERS_KEY, JSON.stringify(savedUsers))
    }
    return savedUsers
  } catch {
    return []
  }
}

const toHex = (bytes) => Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')

const fromHex = (hex) => new Uint8Array(hex.match(/.{1,2}/g).map((byte) => Number.parseInt(byte, 16)))

const hashPassword = async (password, salt) => {
  if (!globalThis.crypto?.subtle) {
    throw new Error('Secure browser storage is unavailable. Try a current browser on localhost.')
  }

  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits'])
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: fromHex(salt), iterations: 120000, hash: 'SHA-256' }, key, 256)
  return toHex(new Uint8Array(bits))
}

const saveSession = (user) => {
  const sessionUser = { ...user }
  delete sessionUser.salt
  delete sessionUser.passwordHash
  delete sessionUser.authSource
  localStorage.setItem(SESSION_KEY, JSON.stringify(sessionUser))
  window.dispatchEvent(new Event(AUTH_CHANGE_EVENT))
  return sessionUser
}

export const clearDemoSession = () => {
  localStorage.removeItem(SESSION_KEY)
  localStorage.removeItem(TOKEN_KEY)
  window.dispatchEvent(new Event(AUTH_CHANGE_EVENT))
}

export const getCurrentDemoUser = () => {
  try {
    const user = JSON.parse(localStorage.getItem(SESSION_KEY) || 'null')
    if (user?.authSource === 'demo') {
      localStorage.removeItem(SESSION_KEY)
      return null
    }
    if (user?.authSource === 'backend' && !localStorage.getItem(TOKEN_KEY)) {
      localStorage.removeItem(SESSION_KEY)
      return null
    }
    return user && typeof user.email === 'string' ? user : null
  } catch {
    return null
  }
}

export const getDemoPatients = () => {
  const allPatients = readUsers().filter((patient) => !patient.role || patient.role === 'patient')
  return [...new Map(allPatients.map((patient) => [patient.email, {
    name: patient.name,
    email: patient.email,
    phone: patient.phone || '',
    address: patient.address || '',
    birthday: patient.birthday || '',
    gender: patient.gender || '',
    photo: patient.photo || ''
  }])).values()]
}

export const hasDemoAdminAccount = () => readUsers().some((user) => user.role === 'admin')

export const removeDemoDoctorAccount = (email, doctorId) => {
  const normalizedEmail = email.trim().toLowerCase()
  const users = readUsers()
  const nextUsers = users.filter((user) => !(
    user.email === normalizedEmail && user.role === 'doctor' && user.doctorId === doctorId
  ))
  localStorage.setItem(USERS_KEY, JSON.stringify(nextUsers))

  if (getCurrentDemoUser()?.email === normalizedEmail) clearDemoSession()
}

export const createDemoAccount = async (name, email, password, { role = 'patient', doctorId, signIn = true } = {}) => {
  const normalizedEmail = email.trim().toLowerCase()
  const users = readUsers()

  if (!['patient', 'doctor', 'admin'].includes(role)) {
    throw new Error('Choose a valid account type.')
  }
  if (role === 'admin' && hasDemoAdminAccount()) {
    throw new Error('A local administrator account has already been created.')
  }
  if (role === 'doctor' && !doctorId) {
    throw new Error('A doctor profile is required for this account.')
  }
  if (users.some((user) => user.email === normalizedEmail)) {
    throw new Error('An account with this email already exists. Please log in instead.')
  }

  const salt = toHex(crypto.getRandomValues(new Uint8Array(16)))
  const user = {
    name: name.trim(),
    email: normalizedEmail,
    role,
    ...(doctorId ? { doctorId } : {}),
    salt,
    passwordHash: await hashPassword(password, salt)
  }

  localStorage.setItem(USERS_KEY, JSON.stringify([...users, user]))
  if (signIn) saveSession(user)
  return { name: user.name, email: user.email, role: user.role, doctorId: user.doctorId }
}

export const loginDemoAccount = async (email, password) => {
  const normalizedEmail = email.trim().toLowerCase()
  const user = readUsers().find((account) => (
    account.email === normalizedEmail && account.salt && account.passwordHash
  ))

  if (!user || await hashPassword(password, user.salt) !== user.passwordHash) {
    throw new Error('Email or password is incorrect.')
  }

  return saveSession(user)
}

export const updateDemoProfile = (updates) => {
  const currentUser = getCurrentDemoUser()
  if (!currentUser) throw new Error('Please log in to edit your profile.')

  if (currentUser.authSource === 'backend') {
    const updatedUser = { ...currentUser, ...updates }
    localStorage.setItem(SESSION_KEY, JSON.stringify(updatedUser))
    window.dispatchEvent(new Event(AUTH_CHANGE_EVENT))
    return updatedUser
  }

  const users = readUsers()
  const userIndex = users.findIndex((user) => user.email === currentUser.email)
  if (userIndex === -1) throw new Error('Your demo account could not be found.')

  const updatedUser = { ...users[userIndex], ...updates }
  users[userIndex] = updatedUser
  localStorage.setItem(USERS_KEY, JSON.stringify(users))
  saveSession(updatedUser)
  return getCurrentDemoUser()
}

export const logoutDemoAccount = async () => {
  clearDemoSession()
}