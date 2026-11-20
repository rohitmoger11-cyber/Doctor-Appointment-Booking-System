import { Router } from 'express'
import DoctorProfile from '../models/DoctorProfile.js'

const router = Router()

const toPublicDoctor = (doctor) => ({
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

router.get('/', async (_request, response) => {
  const doctors = await DoctorProfile.find({ isActive: true })
    .sort({ createdAt: -1 })
    .lean()
  return response.json({ doctors: doctors.map(toPublicDoctor) })
})

export default router
