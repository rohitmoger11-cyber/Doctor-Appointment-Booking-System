import nodemailer from 'nodemailer'

let transporter

const getTransporter = () => {
  const { SMTP_HOST, SMTP_PORT, SMTP_SECURE, SMTP_USER, SMTP_PASS } = process.env
  if (!SMTP_HOST || !SMTP_PORT || !SMTP_USER || !SMTP_PASS || !process.env.EMAIL_FROM) {
    const error = new Error('Email delivery is not configured. Set the SMTP values in backend/.env.')
    error.status = 503
    throw error
  }

  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: SMTP_HOST,
      port: Number(SMTP_PORT),
      secure: SMTP_SECURE === 'true',
      auth: { user: SMTP_USER, pass: SMTP_PASS },
      connectionTimeout: 10000,
      greetingTimeout: 10000,
      socketTimeout: 15000
    })
  }

  return transporter
}

const escapeHtml = (value) => value.replace(/[&<>"']/g, (character) => ({
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;'
}[character]))

export const sendVerificationEmail = async ({ name, email, otp }) => {
  const mailer = getTransporter()
  await mailer.sendMail({
    from: process.env.EMAIL_FROM,
    to: email,
    subject: 'Your HealthHub verification code',
    text: `Hi ${name}, your HealthHub verification code is ${otp}. It expires in 10 minutes. If you did not request this, you can ignore this email.`,
    html: `<p>Hi ${escapeHtml(name)},</p><p>Your HealthHub verification code is:</p><p style="font-size:28px;font-weight:bold;letter-spacing:6px">${otp}</p><p>This code expires in 10 minutes. If you did not request this, you can ignore this email.</p>`
  })
}

export const sendAppointmentConfirmationEmail = async (appointment) => {
  const mailer = getTransporter()
  const appointmentDate = new Date(`${appointment.date}T00:00:00`)
  const formattedDate = appointmentDate.toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  })
  const address = [appointment.doctorAddress.line1, appointment.doctorAddress.line2]
    .filter(Boolean)
    .join(', ')
  const details = [
    `Doctor: ${appointment.doctorName}`,
    `Speciality: ${appointment.speciality}`,
    `Date: ${formattedDate}`,
    `Time: ${appointment.time}`,
    `Appointment fee: $${appointment.fee}`,
    ...(address ? [`Clinic address: ${address}`] : [])
  ]

  await mailer.sendMail({
    from: process.env.EMAIL_FROM,
    to: appointment.patientEmail,
    subject: `Appointment confirmed with ${appointment.doctorName}`,
    text: `Hi ${appointment.patientName},\n\nYour HealthHub appointment is confirmed.\n\n${details.join('\n')}\n\nPlease contact the clinic if you need to make changes.`,
    html: `<p>Hi ${escapeHtml(appointment.patientName)},</p><p>Your HealthHub appointment is <strong>confirmed</strong>.</p><ul>${details.map((detail) => `<li>${escapeHtml(detail)}</li>`).join('')}</ul><p>Please contact the clinic if you need to make changes.</p>`
  })
}
