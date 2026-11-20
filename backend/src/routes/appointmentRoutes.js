import { Router } from 'express'
import rateLimit from 'express-rate-limit'
import Appointment from '../models/Appointment.js'
import DoctorProfile from '../models/DoctorProfile.js'
import { requireDoctor, requirePatient, requireUser } from '../middleware/requireUser.js'
import { sendAppointmentConfirmationEmail } from '../services/emailService.js'
import { createEnvironmentDoctorDemoAppointments } from '../utils/environmentDoctorDemoAppointments.js'

const router = Router()
const bookingLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { message: 'Too many appointment requests. Please try again later.' }
})
const allowedTimes = new Set(['8:00 am', '8:30 am', '9:00 am', '9:30 am', '10:00 am', '10:30 am', '11:00 am', '11:30 am'])

class RequestError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

const toPublicAppointment = (appointment) => {
  const data = appointment.toObject ? appointment.toObject() : appointment
  return {
    id: data._id.toString(),
    doctorId: data.doctorId,
    doctorName: data.doctorName,
    doctorImage: data.doctorImage,
    speciality: data.speciality,
    doctorAddress: data.doctorAddress,
    patientName: data.patientName,
    patientEmail: data.patientEmail,
    date: data.date,
    time: data.time,
    fee: data.fee,
    paymentStatus: data.paymentStatus,
    status: data.status,
    confirmationEmailSentAt: data.confirmationEmailSentAt
  }
}

router.post('/', requireUser, requirePatient, bookingLimiter, async (request, response) => {
  const { doctorId, date, time } = request.body || {}
  if (typeof doctorId !== 'string' || !doctorId || typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !allowedTimes.has(time)) {
    throw new RequestError(400, 'Choose a valid doctor, date, and appointment time.')
  }

  const doctor = await DoctorProfile.findOne({ doctorId, isActive: true }).lean()
  if (!doctor) throw new RequestError(404, 'This doctor is not currently accepting online appointments.')

  const existingAppointment = await Appointment.findOne({
    doctorId,
    date,
    time,
    status: { $in: ['pending', 'confirmed'] }
  }).lean()
  if (existingAppointment) throw new RequestError(409, 'That appointment slot has just been booked. Please choose another time.')

  const appointment = await Appointment.create({
    patientId: request.user._id,
    patientName: request.user.name,
    patientEmail: request.user.email,
    doctorId: doctor.doctorId,
    doctorName: doctor.name,
    doctorImage: doctor.image,
    speciality: doctor.speciality,
    doctorAddress: doctor.address,
    date,
    time,
    fee: doctor.fees
  })
  return response.status(201).json({ appointment: toPublicAppointment(appointment) })
})

router.get('/mine', requireUser, requirePatient, async (request, response) => {
  const appointments = await Appointment.find({ patientId: request.user._id }).sort({ date: 1, time: 1 }).lean()
  return response.json({ appointments: appointments.map(toPublicAppointment) })
})

router.get('/doctor', requireUser, requireDoctor, async (request, response) => {
  if (request.user.environmentDoctor) {
    return response.json({
      appointments: createEnvironmentDoctorDemoAppointments({
        doctorId: request.user.doctorId,
        doctorName: request.user.name
      })
    })
  }

  const appointments = await Appointment.find({ doctorId: request.user.doctorId }).sort({ date: 1, time: 1 }).lean()
  return response.json({ appointments: appointments.map(toPublicAppointment) })
})

router.patch('/:appointmentId/status', requireUser, requireDoctor, async (request, response) => {
  if (request.user.environmentDoctor) {
    throw new RequestError(403, 'Sample appointments are read-only.')
  }

  const { status } = request.body || {}
  if (status !== 'confirmed' && status !== 'completed') {
    throw new RequestError(400, 'Choose a valid appointment status.')
  }

  const appointment = await Appointment.findOne({
    _id: request.params.appointmentId,
    doctorId: request.user.doctorId
  })
  if (!appointment) throw new RequestError(404, 'Appointment not found for this doctor.')

  if (status === 'confirmed') {
    if (appointment.status === 'cancelled' || appointment.status === 'completed') {
      throw new RequestError(409, 'This appointment can no longer be confirmed.')
    }
    if (appointment.status === 'pending') {
      appointment.status = 'confirmed'
      await appointment.save()
    }
    if (appointment.confirmationEmailSentAt) {
      return response.json({
        appointment: toPublicAppointment(appointment),
        emailSent: true,
        message: 'Appointment is confirmed and the patient email was already sent.'
      })
    }

    try {
      await sendAppointmentConfirmationEmail(appointment)
      appointment.confirmationEmailSentAt = new Date()
      await appointment.save()
      return response.json({
        appointment: toPublicAppointment(appointment),
        emailSent: true,
        message: 'Appointment confirmed and the patient email was sent.'
      })
    } catch (error) {
      console.error('Appointment confirmation email failed:', error)
      return response.json({
        appointment: toPublicAppointment(appointment),
        emailSent: false,
        message: error.status === 503
          ? error.message
          : 'Appointment confirmed, but the email could not be sent. You can retry from this page.'
      })
    }
  }

  if (appointment.status === 'cancelled' || appointment.status === 'completed') {
    throw new RequestError(409, 'This appointment can no longer be completed.')
  }
  appointment.status = 'completed'
  await appointment.save()
  return response.json({
    appointment: toPublicAppointment(appointment),
    emailSent: Boolean(appointment.confirmationEmailSentAt),
    message: 'Appointment marked as completed.'
  })
})

router.delete('/:appointmentId', requireUser, requirePatient, async (request, response) => {
  const appointment = await Appointment.findOne({
    _id: request.params.appointmentId,
    patientId: request.user._id,
    status: 'pending'
  })
  if (!appointment) throw new RequestError(404, 'Pending appointment not found.')
  await appointment.deleteOne()
  return response.status(204).end()
})

export default router
