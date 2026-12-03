import { getCurrentDemoUser, logoutDemoAccount } from './demoAuth'

export const getCurrentDemoDoctor = () => {
  const user = getCurrentDemoUser()
  return user?.role === 'doctor' && user.doctorId ? user : null
}

export const logoutDemoDoctor = () => logoutDemoAccount()
