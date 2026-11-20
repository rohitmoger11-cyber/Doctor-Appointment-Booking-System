import { Router } from 'express'
import bcrypt from 'bcryptjs'
import mongoose from 'mongoose'
import Appointment from '../models/Appointment.js'
import DoctorProfile from '../models/DoctorProfile.js'
import User from '../models/User.js'
import { requireAdmin } from '../middleware/requireUser.js'

const router = Router()
router.use(requireAdmin)

const normalizeEmail = (email) => (
  typeof email === 'string' ? email.trim().toLowerCase() : ''
)

const publicDoctor = (doctor) => ({
  _id: doctor.doctorId,
  name: doctor.name,
  email: doctor.email,
  image: doctor.image,
  speciality: doctor.speciality,
  degree: doctor.degree,
  experience: doctor.experience,
  fees: doctor.fees,
  about: doctor.about,
  address: doctor.address,
  isBackendManaged: true
})

const publicAppointment = (appointment) => ({
  id: appointment._id.toString(),
  doctorId: appointment.doctorId,
  doctorName: appointment.doctorName,
  doctorImage: appointment.doctorImage,
  speciality: appointment.speciality,
  doctorAddress: appointment.doctorAddress,
  patientName: appointment.patientName,
  patientEmail: appointment.patientEmail,
  date: appointment.date,
  time: appointment.time,
  fee: appointment.fee,
  paymentStatus: appointment.paymentStatus,
  status: appointment.status,
  confirmationEmailSentAt: appointment.confirmationEmailSentAt
})

class RequestError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

const validateDoctorInput = (body = {}) => {
  const email = normalizeEmail(body.email)
  const password = typeof body.password === 'string' ? body.password : ''
  const image = typeof body.image === 'string' ? body.image : ''
  const address = body.address || {}
  const doctor = {
    name: typeof body.name === 'string' ? body.name.trim() : '',
    email,
    image,
    speciality: typeof body.speciality === 'string' ? body.speciality.trim() : '',
    degree: typeof body.degree === 'string' ? body.degree.trim() : '',
    experience: typeof body.experience === 'string' ? body.experience.trim() : '',
    fees: typeof body.fees === 'number' ? body.fees : Number.NaN,
    about: typeof body.about === 'string' ? body.about.trim() : '',
    address: {
      line1: typeof address.line1 === 'string' ? address.line1.trim() : '',
      line2: typeof address.line2 === 'string' ? address.line2.trim() : ''
    }
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
    throw new RequestError(400, 'Enter a valid doctor email address.')
  }
  if (password.length < 8 || Buffer.byteLength(password, 'utf8') > 72) {
    throw new RequestError(400, 'Doctor password must be at least 8 characters and no more than 72 bytes.')
  }
  if (doctor.name.length < 2 || doctor.name.length > 100) {
    throw new RequestError(400, 'Enter a doctor name between 2 and 100 characters.')
  }
  if (!doctor.image || doctor.image.length > 2800000 || !/^(data:image\/(?:png|jpeg|webp);base64,|https:\/\/|\/(?!\/))/i.test(doctor.image)) {
    throw new RequestError(400, 'Choose a supported doctor image.')
  }
  if (!doctor.speciality || doctor.speciality.length > 100 || !doctor.degree || doctor.degree.length > 120) {
    throw new RequestError(400, 'Enter a valid speciality and education.')
  }
  if (!doctor.experience || doctor.experience.length > 60 || !Number.isFinite(doctor.fees) || doctor.fees < 0) {
    throw new RequestError(400, 'Enter valid experience and appointment fees.')
  }
  if (!doctor.about || doctor.about.length > 1000 || !doctor.address.line1 || !doctor.address.line2) {
    throw new RequestError(400, 'Enter the doctor description and both address lines.')
  }

  return { doctor, password }
}

router.get('/doctors', async (_request, response) => {
  const doctors = await DoctorProfile.find({ isActive: true }).sort({ createdAt: -1 }).lean()
  return response.json({ doctors: doctors.map(publicDoctor) })
})

router.get('/appointments', async (_request, response) => {
  const appointments = await Appointment.find().sort({ date: 1, time: 1 }).lean()
  return response.json({ appointments: appointments.map(publicAppointment) })
})

router.get('/patients', async (_request, response) => {
  const patients = await User.find({ role: 'patient', isActive: true })
    .select('name email createdAt')
    .sort({ createdAt: -1 })
    .lean()
  return response.json({
    patients: patients.map((patient) => ({
      name: patient.name,
      email: patient.email,
      phone: '',
      birthday: '',
      photo: ''
    }))
  })
})

router.post('/doctors', async (request, response) => {
  const { doctor, password } = validateDoctorInput(request.body)
  if (await User.exists({ email: doctor.email })) {
    throw new RequestError(409, 'An account already exists for this email.')
  }

  const doctorId = new mongoose.Types.ObjectId().toString()
  let user
  try {
    user = await User.create({
      name: doctor.name,
      email: doctor.email,
      passwordHash: await bcrypt.hash(password, 12),
      role: 'doctor',
      doctorId,
      isActive: true,
      emailVerifiedAt: new Date()
    })
  } catch (error) {
    if (error.code === 11000) throw new RequestError(409, 'An account already exists for this email.')
    throw error
  }

  try {
    const profile = await DoctorProfile.create({ ...doctor, doctorId, userId: user._id })
    return response.status(201).json({ doctor: publicDoctor(profile.toObject()) })
  } catch (error) {
    await User.deleteOne({ _id: user._id })
    if (error.code === 11000) throw new RequestError(409, 'A doctor account already exists for this profile.')
    throw error
  }
})

router.patch('/appointments/:appointmentId/cancel', async (request, response) => {
  const appointment = await Appointment.findOneAndUpdate(
    { _id: request.params.appointmentId, status: { $in: ['pending', 'confirmed'] } },
    { $set: { status: 'cancelled' } },
    { new: true }
  )
  if (!appointment) throw new RequestError(404, 'Active appointment not found.')
  return response.json({ appointment: publicAppointment(appointment) })
})

router.delete('/doctors/:doctorId', async (request, response) => {
  const profile = await DoctorProfile.findOneAndUpdate(
    { doctorId: request.params.doctorId, isActive: true },
    { $set: { isActive: false } },
    { new: true }
  )
  if (!profile) throw new RequestError(404, 'Doctor profile not found.')
  await User.updateOne({ _id: profile.userId }, { $set: { isActive: false } })
  return response.status(204).end()
})

export default router
