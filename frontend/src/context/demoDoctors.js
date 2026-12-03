import { useEffect, useState } from 'react'
import { doctors as builtInDoctors } from '../assets/assets'
import { createDemoAccount, removeDemoDoctorAccount } from './demoAuth'

const DOCTORS_KEY = 'healthhub_demo_doctors'
export const DOCTORS_CHANGE_EVENT = 'healthhub:doctors-change'

const readAddedDoctors = () => {
  try {
    const savedDoctors = JSON.parse(localStorage.getItem(DOCTORS_KEY) || '[]')
    return Array.isArray(savedDoctors) ? savedDoctors : []
  } catch {
    return []
  }
}

export const getDemoDoctors = () => [...builtInDoctors, ...readAddedDoctors()]

const announceChange = () => window.dispatchEvent(new Event(DOCTORS_CHANGE_EVENT))

export const addDemoDoctor = (doctor) => {
  const savedDoctors = readAddedDoctors()
  const newDoctor = {
    ...doctor,
    _id: `demo-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    isDemoAdded: true
  }

  localStorage.setItem(DOCTORS_KEY, JSON.stringify([...savedDoctors, newDoctor]))
  announceChange()
  return newDoctor
}

export const removeDemoDoctor = (doctorId) => {
  const savedDoctors = readAddedDoctors()
  const removedDoctor = savedDoctors.find((doctor) => doctor._id === doctorId)
  const nextDoctors = savedDoctors.filter((doctor) => doctor._id !== doctorId)

  if (!removedDoctor) {
    throw new Error('This doctor is not in the demo doctor list.')
  }

  localStorage.setItem(DOCTORS_KEY, JSON.stringify(nextDoctors))
  removeDemoDoctorAccount(removedDoctor.email, removedDoctor._id)
  announceChange()
  return nextDoctors
}

export const createDemoDoctorAccount = async (doctor, password) => {
  const newDoctor = addDemoDoctor(doctor)
  try {
    await createDemoAccount(newDoctor.name, newDoctor.email, password, {
      role: 'doctor',
      doctorId: newDoctor._id,
      signIn: false
    })
    return newDoctor
  } catch (error) {
    removeDemoDoctor(newDoctor._id)
    throw error
  }
}

export const useDemoDoctors = () => {
  const [state, setState] = useState({ doctors: getDemoDoctors(), error: '' })

  useEffect(() => {
    const refreshDoctors = () => setState({ doctors: getDemoDoctors(), error: '' })
    window.addEventListener(DOCTORS_CHANGE_EVENT, refreshDoctors)
    window.addEventListener('storage', refreshDoctors)

    return () => {
      window.removeEventListener(DOCTORS_CHANGE_EVENT, refreshDoctors)
      window.removeEventListener('storage', refreshDoctors)
    }
  }, [])

  return state
}
