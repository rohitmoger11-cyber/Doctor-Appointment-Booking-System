import mongoose from 'mongoose'

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 100 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 254 },
  passwordHash: { type: String, required: true, select: false },
  role: { type: String, enum: ['patient', 'doctor'], default: 'patient' },
  doctorId: { type: String, unique: true, sparse: true },
  isActive: { type: Boolean, default: true },
  emailVerifiedAt: { type: Date, required: true }
}, { timestamps: true })

export default mongoose.model('User', userSchema)
