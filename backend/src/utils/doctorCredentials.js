export const ENVIRONMENT_DOCTOR_ID = 'env-configured-doctor'

export const isValidConfiguredDoctorPassword = (password) => (
  typeof password === 'string'
  && password.length >= 12
  && Buffer.byteLength(password, 'utf8') <= 72
  && !/replace-with|change-me|changeme/i.test(password)
)

export const isEnvironmentDoctorLoginEnabled = ({ email, doctorEmail, doctorPassword, nodeEnv }) => {
  const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : ''
  const normalizedDoctorEmail = typeof doctorEmail === 'string' ? doctorEmail.trim().toLowerCase() : ''

  return nodeEnv !== 'production'
    && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedDoctorEmail)
    && normalizedEmail === normalizedDoctorEmail
    && isValidConfiguredDoctorPassword(doctorPassword)
}
