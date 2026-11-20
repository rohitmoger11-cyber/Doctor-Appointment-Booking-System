import { useEffect, useState } from 'react'
import { doctors as builtInDoctors } from '../assets/assets'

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
  const nextDoctors = savedDoctors.filter((doctor) => doctor._id !== doctorId)

  if (nextDoctors.length === savedDoctors.length) {
    throw new Error('This doctor is not in the demo doctor list.')
  }

  localStorage.setItem(DOCTORS_KEY, JSON.stringify(nextDoctors))
  announceChange()
  return nextDoctors
}

export const useDemoDoctors = () => {
  const [doctorList, setDoctorList] = useState(getDemoDoctors)

  useEffect(() => {
    const refreshDoctors = () => setDoctorList(getDemoDoctors())
    window.addEventListener(DOCTORS_CHANGE_EVENT, refreshDoctors)
    window.addEventListener('storage', refreshDoctors)

    return () => {
      window.removeEventListener(DOCTORS_CHANGE_EVENT, refreshDoctors)
      window.removeEventListener('storage', refreshDoctors)
    }
  }, [])

  return doctorList
}
