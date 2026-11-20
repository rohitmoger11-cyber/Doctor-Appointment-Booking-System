import mongoose from 'mongoose'

const appointmentSchema = new mongoose.Schema({
  patientId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  patientName: { type: String, required: true, maxlength: 100 },
  patientEmail: { type: String, required: true, lowercase: true, maxlength: 254 },
  doctorId: { type: String, required: true, index: true },
  doctorName: { type: String, required: true, maxlength: 100 },
  doctorImage: { type: String, required: true, maxlength: 2800000 },
  speciality: { type: String, required: true, maxlength: 100 },
  doctorAddress: {
    line1: { type: String, required: true, maxlength: 200 },
    line2: { type: String, required: true, maxlength: 200 }
  },
  date: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
  time: { type: String, required: true, maxlength: 20 },
  fee: { type: Number, required: true, min: 0 },
  paymentStatus: { type: String, enum: ['unpaid', 'paid'], default: 'unpaid' },
  status: { type: String, enum: ['pending', 'confirmed', 'completed', 'cancelled'], default: 'pending' },
  confirmationEmailSentAt: { type: Date, default: null }
}, { timestamps: true })

appointmentSchema.index({ doctorId: 1, date: 1, time: 1, status: 1 })

export default mongoose.model('Appointment', appointmentSchema)
