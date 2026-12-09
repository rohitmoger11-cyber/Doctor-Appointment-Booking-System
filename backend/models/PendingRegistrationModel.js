import mongoose from "mongoose";

const pendingRegistrationSchema = new mongoose.Schema({
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    otpHash: { type: String, required: true },
    attempts: { type: Number, default: 0 },
    resendCount: { type: Number, default: 0 },
    lastSentAt: { type: Date, required: true },
    expiresAt: { type: Date, required: true, expires: 0 }
});

const pendingRegistrationModel =
    mongoose.models.pendingRegistration ||
    mongoose.model("PendingRegistration", pendingRegistrationSchema);

export default pendingRegistrationModel;
