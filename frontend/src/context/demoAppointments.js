import { getCurrentDemoUser } from './demoAuth'

export const APPOINTMENTS_CHANGE_EVENT = 'healthhub:appointments-change'

const getStorageKey = (email) => `healthhub_demo_appointments:${email.toLowerCase()}`

const readAppointments = (email) => {
  try {
    const appointments = JSON.parse(localStorage.getItem(getStorageKey(email)) || '[]')
    return Array.isArray(appointments) ? appointments : []
  } catch {
    return []
  }
}

const announceChange = (email) => {
  window.dispatchEvent(new CustomEvent(APPOINTMENTS_CHANGE_EVENT, { detail: { email } }))
}

export const getDemoAppointments = (email) => readAppointments(email)

export const createDemoAppointment = (appointment) => {
  const user = getCurrentDemoUser()
  if (!user) throw new Error('Please log in before booking an appointment.')

  const appointments = readAppointments(user.email)
  const newAppointment = {
    ...appointment,
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    paymentStatus: 'unpaid'
  }

  localStorage.setItem(getStorageKey(user.email), JSON.stringify([...appointments, newAppointment]))
  announceChange(user.email)
  return newAppointment
}

export const updateDemoAppointment = (id, updates) => {
  const user = getCurrentDemoUser()
  if (!user) throw new Error('Please log in to manage your appointments.')

  const appointments = readAppointments(user.email).map((appointment) => (
    appointment.id === id ? { ...appointment, ...updates } : appointment
  ))

  localStorage.setItem(getStorageKey(user.email), JSON.stringify(appointments))
  announceChange(user.email)
  return appointments
}

export const cancelDemoAppointment = (id) => {
  const user = getCurrentDemoUser()
  if (!user) throw new Error('Please log in to manage your appointments.')

  const appointments = readAppointments(user.email).filter((appointment) => appointment.id !== id)
  localStorage.setItem(getStorageKey(user.email), JSON.stringify(appointments))
  announceChange(user.email)
  return appointments
}