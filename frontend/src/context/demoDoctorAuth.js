const DOCTOR_SESSION_KEY = 'healthhub_demo_doctor_session'
const DEMO_DOCTOR = {
  email: 'doctor@gmail.com',
  password: 'doctor',
  doctorId: 'doc1'
}

export const getCurrentDemoDoctor = () => {
  try {
    const session = JSON.parse(localStorage.getItem(DOCTOR_SESSION_KEY) || 'null')
    return session && typeof session.email === 'string' && typeof session.doctorId === 'string'
      ? session
      : null
  } catch {
    return null
  }
}

export const loginDemoDoctor = (email, password) => {
  if (email.trim().toLowerCase() !== DEMO_DOCTOR.email || password !== DEMO_DOCTOR.password) {
    throw new Error('Email or password is incorrect.')
  }

  const session = { email: DEMO_DOCTOR.email, doctorId: DEMO_DOCTOR.doctorId }
  localStorage.setItem(DOCTOR_SESSION_KEY, JSON.stringify(session))
  return session
}

export const logoutDemoDoctor = () => localStorage.removeItem(DOCTOR_SESSION_KEY)
