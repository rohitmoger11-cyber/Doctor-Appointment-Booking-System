import { getCurrentDemoUser } from './demoAuth'

export const APPOINTMENTS_CHANGE_EVENT = 'healthhub:appointments-change'

const getStorageKey = (email) => `healthhub_demo_appointments:${email.toLowerCase()}`
const presentationDemoBookingIds = new Set(['demo-booking-pending', 'demo-booking-confirmed'])

const readAppointments = (email) => {
  try {
    const appointments = JSON.parse(localStorage.getItem(getStorageKey(email)) || '[]')
    if (!Array.isArray(appointments)) return []
    const savedAppointments = appointments.filter((appointment) => !presentationDemoBookingIds.has(appointment.id))
    if (savedAppointments.length !== appointments.length) {
      localStorage.setItem(getStorageKey(email), JSON.stringify(savedAppointments))
    }
    return savedAppointments
  } catch {
    return []
  }
}

const announceChange = (email) => {
  window.dispatchEvent(new CustomEvent(APPOINTMENTS_CHANGE_EVENT, { detail: { email } }))
}

export const getDemoAppointments = (email) => readAppointments(email)

export const getAllDemoAppointments = () => {
  const appointments = []

  for (let index = 0; index < localStorage.length; index += 1) {
    const key = localStorage.key(index)
    if (!key?.startsWith('healthhub_demo_appointments:')) continue

    const email = key.slice('healthhub_demo_appointments:'.length)
    for (const appointment of readAppointments(email)) {
      appointments.push({ ...appointment, patientEmail: email })
    }
  }

  return appointments.sort((first, second) => (
    `${second.date || ''} ${second.time || ''}`.localeCompare(`${first.date || ''} ${first.time || ''}`)
  ))
}

export const cancelAnyDemoAppointment = (email, id) => {
  const appointments = readAppointments(email)
  const nextAppointments = appointments.filter((appointment) => appointment.id !== id)

  if (nextAppointments.length === appointments.length) {
    throw new Error('This appointment could not be found.')
  }

  localStorage.setItem(getStorageKey(email), JSON.stringify(nextAppointments))
  announceChange(email)
  return nextAppointments
}

export const updateAnyDemoAppointment = (email, id, updates) => {
  const appointments = readAppointments(email)
  let found = false
  const nextAppointments = appointments.map((appointment) => {
    if (appointment.id !== id) return appointment
    found = true
    return { ...appointment, ...updates }
  })

  if (!found) throw new Error('This appointment could not be found.')

  localStorage.setItem(getStorageKey(email), JSON.stringify(nextAppointments))
  announceChange(email)
  return nextAppointments
}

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