import mongoose from 'mongoose'

const doctorProfileSchema = new mongoose.Schema({
  doctorId: { type: String, required: true, unique: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  name: { type: String, required: true, trim: true, maxlength: 100 },
  email: { type: String, required: true, lowercase: true, trim: true, maxlength: 254 },
  image: { type: String, required: true, maxlength: 2800000 },
  speciality: { type: String, required: true, trim: true, maxlength: 100 },
  degree: { type: String, required: true, trim: true, maxlength: 120 },
  experience: { type: String, required: true, trim: true, maxlength: 60 },
  fees: { type: Number, required: true, min: 0 },
  about: { type: String, required: true, trim: true, maxlength: 1000 },
  address: {
    line1: { type: String, required: true, trim: true, maxlength: 200 },
    line2: { type: String, required: true, trim: true, maxlength: 200 }
  },
  isActive: { type: Boolean, default: true }
}, { timestamps: true })

export default mongoose.model('DoctorProfile', doctorProfileSchema)
