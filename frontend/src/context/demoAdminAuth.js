const ADMIN_SESSION_KEY = 'healthhub_demo_admin_session'

export const isDemoAdminAuthenticated = () => localStorage.getItem(ADMIN_SESSION_KEY) === 'true'

export const loginDemoAdmin = (email, password) => {
  if (email.trim().toLowerCase() !== 'admin@gmail.com' || password !== 'admin') {
    throw new Error('Email or password is incorrect.')
  }

  localStorage.setItem(ADMIN_SESSION_KEY, 'true')
}

export const logoutDemoAdmin = () => localStorage.removeItem(ADMIN_SESSION_KEY)
