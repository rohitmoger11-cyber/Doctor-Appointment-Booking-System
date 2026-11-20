const USERS_KEY = 'healthhub_demo_users'
const SESSION_KEY = 'healthhub_demo_session'
export const AUTH_CHANGE_EVENT = 'healthhub:auth-change'

const readUsers = () => {
  try {
    const users = JSON.parse(localStorage.getItem(USERS_KEY) || '[]')
    return Array.isArray(users) ? users : []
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
  const { salt, passwordHash, ...sessionUser } = user
  localStorage.setItem(SESSION_KEY, JSON.stringify(sessionUser))
  window.dispatchEvent(new Event(AUTH_CHANGE_EVENT))
}

export const getCurrentDemoUser = () => {
  try {
    const user = JSON.parse(localStorage.getItem(SESSION_KEY) || 'null')
    return user && typeof user.email === 'string' ? user : null
  } catch {
    return null
  }
}

export const getDemoPatients = () => readUsers().map(({ name, email, phone, address, birthday, gender, photo }) => ({
  name,
  email,
  phone: phone || '',
  address: address || '',
  birthday: birthday || '',
  gender: gender || '',
  photo: photo || ''
}))

export const createDemoAccount = async (name, email, password) => {
  const normalizedEmail = email.trim().toLowerCase()
  const users = readUsers()

  if (users.some((user) => user.email === normalizedEmail)) {
    throw new Error('An account with this email already exists. Please log in instead.')
  }

  const salt = toHex(crypto.getRandomValues(new Uint8Array(16)))
  const user = {
    name: name.trim(),
    email: normalizedEmail,
    salt,
    passwordHash: await hashPassword(password, salt)
  }

  localStorage.setItem(USERS_KEY, JSON.stringify([...users, user]))
  saveSession(user)
  return { name: user.name, email: user.email }
}

export const loginDemoAccount = async (email, password) => {
  const normalizedEmail = email.trim().toLowerCase()
  const user = readUsers().find((account) => account.email === normalizedEmail)

  if (!user || await hashPassword(password, user.salt) !== user.passwordHash) {
    throw new Error('Email or password is incorrect.')
  }

  saveSession(user)
  return { name: user.name, email: user.email }
}

export const updateDemoProfile = (updates) => {
  const currentUser = getCurrentDemoUser()
  if (!currentUser) throw new Error('Please log in to edit your profile.')

  const users = readUsers()
  const userIndex = users.findIndex((user) => user.email === currentUser.email)
  if (userIndex === -1) throw new Error('Your demo account could not be found.')

  const updatedUser = { ...users[userIndex], ...updates }
  users[userIndex] = updatedUser
  localStorage.setItem(USERS_KEY, JSON.stringify(users))
  saveSession(updatedUser)
  return getCurrentDemoUser()
}

export const logoutDemoAccount = () => {
  localStorage.removeItem(SESSION_KEY)
  window.dispatchEvent(new Event(AUTH_CHANGE_EVENT))
}