import { getCurrentDemoUser, logoutDemoAccount } from './demoAuth'

export const isDemoAdminAuthenticated = () => (
  getCurrentDemoUser()?.role === 'admin'
)

export const logoutDemoAdmin = () => logoutDemoAccount()
