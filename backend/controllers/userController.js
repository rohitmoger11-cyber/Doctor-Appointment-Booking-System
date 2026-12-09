import validator from "validator";
import bcrypt from "bcrypt";
import userModel from "../models/userModel.js";
import jwt from "jsonwebtoken";
import { createHmac, randomInt, randomUUID, timingSafeEqual } from "node:crypto";
import { unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { imageExtensions, uploadsDirectory } from "../middlewares/multer.js";
import doctorModel from "../models/doctorModel.js";
import appointmentModel from "../models/AppointmentModel.js";
import pendingRegistrationModel from "../models/PendingRegistrationModel.js";
import { sendAppointmentConfirmation, sendRegistrationOtp } from "../utils/emailService.js";
import Razorpay from "razorpay"


const REGISTRATION_OTP_TTL_MS = 10 * 60 * 1000;
const REGISTRATION_OTP_RESEND_MS = 60 * 1000;
const REGISTRATION_OTP_MAX_ATTEMPTS = 5;
const REGISTRATION_OTP_MAX_RESENDS = 5;

const hashRegistrationOtp = (email, otp) => createHmac("sha256", process.env.JWT_SECRET)
    .update(`${email}:${otp}`)
    .digest();

const isSameHash = (firstHash, secondHash) => {
    const first = Buffer.from(firstHash, "hex");
    const second = Buffer.from(secondHash, "hex");
    return first.length === second.length && timingSafeEqual(first, second);
};

const getEmailAddress = (email) => typeof email === "string" ? email.trim().toLowerCase() : "";

const sendOtpWithRollback = async (pending, replacement, otp) => {
    const updated = await pendingRegistrationModel.findOneAndUpdate(
        pending ? { _id: pending._id } : { email: replacement.email },
        { $set: replacement },
        { returnDocument: "after", upsert: !pending, setDefaultsOnInsert: true }
    );

    try {
        await sendRegistrationOtp(updated.email, updated.name, otp);
        return updated;
    } catch (error) {
        try {
            if (pending) {
                await pendingRegistrationModel.findByIdAndUpdate(pending._id, {
                    $set: {
                        name: pending.name,
                        passwordHash: pending.passwordHash,
                        otpHash: pending.otpHash,
                        attempts: pending.attempts,
                        resendCount: pending.resendCount,
                        lastSentAt: pending.lastSentAt,
                        expiresAt: pending.expiresAt
                    }
                });
            } else {
                await pendingRegistrationModel.deleteOne({ _id: updated._id, otpHash: replacement.otpHash });
            }
        } catch (rollbackError) {
            console.error("Failed to restore pending registration after email delivery error:", rollbackError);
        }
        throw error;
    }
};

const requestRegistrationOtp = async (req, res) => {
    try {
        const { name, password } = req.body || {};
        const email = getEmailAddress(req.body?.email);

        if (typeof name !== "string" || !name.trim() || !email || typeof password !== "string") {
            return res.status(400).json({ success: false, message: "Please fill all the fields" });
        }
        if (!validator.isEmail(email)) {
            return res.status(400).json({ success: false, message: "Please enter a valid email" });
        }
        if (name.trim().length > 100) {
            return res.status(400).json({ success: false, message: "Name must be 100 characters or fewer" });
        }
        if (password.length < 8 || Buffer.byteLength(password, "utf8") > 72) {
            return res.status(400).json({
                success: false,
                message: "Password must be at least 8 characters and no more than 72 bytes"
            });
        }
        if (!process.env.JWT_SECRET) {
            throw new Error("JWT secret is not configured");
        }

        const existingUser = await userModel.findOne({ email });
        if (existingUser) {
            return res.status(409).json({ success: false, message: "An account with this email already exists. Please log in." });
        }

        const now = new Date();
        const pending = await pendingRegistrationModel.findOne({ email }).lean();
        if (pending && pending.expiresAt > now) {
            if (pending.resendCount >= REGISTRATION_OTP_MAX_RESENDS) {
                return res.json({
                    success: true,
                    message: "Please verify the code already sent. No more codes can be sent for this registration.",
                    expiresInSeconds: Math.max(0, Math.ceil((pending.expiresAt.getTime() - now.getTime()) / 1000)),
                    retryAfterSeconds: Math.max(0, Math.ceil((pending.expiresAt.getTime() - now.getTime()) / 1000))
                });
            }
            const retryAfterSeconds = Math.ceil(
                (pending.lastSentAt.getTime() + REGISTRATION_OTP_RESEND_MS - now.getTime()) / 1000
            );
            if (retryAfterSeconds > 0) {
                return res.json({
                    success: true,
                    message: "A verification code was already sent. Please check your email.",
                    expiresInSeconds: Math.max(0, Math.ceil((pending.expiresAt.getTime() - now.getTime()) / 1000)),
                    retryAfterSeconds
                });
            }
        }

        const resendCount = pending && pending.expiresAt > now ? pending.resendCount + 1 : 0;
        const otp = String(randomInt(100000, 1000000));
        const replacement = {
            name: name.trim(),
            email,
            passwordHash: await bcrypt.hash(password, 10),
            otpHash: hashRegistrationOtp(email, otp).toString("hex"),
            attempts: 0,
            resendCount,
            lastSentAt: now,
            expiresAt: new Date(now.getTime() + REGISTRATION_OTP_TTL_MS)
        };
        await sendOtpWithRollback(pending, replacement, otp);

        return res.json({
            success: true,
            message: "A verification code has been sent to your email.",
            expiresInSeconds: REGISTRATION_OTP_TTL_MS / 1000,
            retryAfterSeconds: REGISTRATION_OTP_RESEND_MS / 1000
        });
    } catch (error) {
        if (error.code === "MAIL_NOT_CONFIGURED") {
            return res.status(503).json({
                success: false,
                message: "Email delivery is not configured. Set MAIL_HOST, MAIL_PORT, MAIL_USER, MAIL_PASS, and MAIL_FROM in the backend environment."
            });
        }
        if (error.code === "MAIL_DELIVERY_FAILED") {
            console.error("Failed to deliver registration OTP:", error.cause || error);
            return res.status(502).json({ success: false, message: "Unable to send verification email. Please try again." });
        }
        console.error("Failed to start user registration:", error);
        return res.status(500).json({ success: false, message: "Unable to start registration. Please try again." });
    }
}

const resendRegistrationOtp = async (req, res) => {
    try {
        const email = getEmailAddress(req.body?.email);
        if (!email || !validator.isEmail(email)) {
            return res.status(400).json({ success: false, message: "Please enter a valid email" });
        }
        if (!process.env.JWT_SECRET) {
            throw new Error("JWT secret is not configured");
        }

        const now = new Date();
        const pending = await pendingRegistrationModel.findOne({ email }).lean();
        if (!pending || pending.expiresAt <= now) {
            if (pending) await pendingRegistrationModel.deleteOne({ _id: pending._id });
            return res.status(404).json({ success: false, message: "Registration expired. Please start again." });
        }
        if (pending.resendCount >= REGISTRATION_OTP_MAX_RESENDS) {
            const retryAfterSeconds = Math.max(0, Math.ceil((pending.expiresAt.getTime() - now.getTime()) / 1000));
            return res.status(429).json({
                success: false,
                message: "Too many verification codes requested. Please verify the current code or wait for it to expire.",
                retryAfterSeconds
            });
        }

        const retryAfterSeconds = Math.ceil(
            (pending.lastSentAt.getTime() + REGISTRATION_OTP_RESEND_MS - now.getTime()) / 1000
        );
        if (retryAfterSeconds > 0) {
            return res.status(429).json({
                success: false,
                message: "Please wait before requesting another verification code.",
                retryAfterSeconds
            });
        }

        const otp = String(randomInt(100000, 1000000));
        const replacement = {
            name: pending.name,
            email: pending.email,
            passwordHash: pending.passwordHash,
            otpHash: hashRegistrationOtp(email, otp).toString("hex"),
            attempts: 0,
            resendCount: pending.resendCount + 1,
            lastSentAt: now,
            expiresAt: new Date(now.getTime() + REGISTRATION_OTP_TTL_MS)
        };
        await sendOtpWithRollback(pending, replacement, otp);

        return res.json({
            success: true,
            message: "A new verification code has been sent.",
            expiresInSeconds: REGISTRATION_OTP_TTL_MS / 1000,
            retryAfterSeconds: REGISTRATION_OTP_RESEND_MS / 1000
        });
    } catch (error) {
        if (error.code === "MAIL_NOT_CONFIGURED") {
            return res.status(503).json({
                success: false,
                message: "Email delivery is not configured. Set MAIL_HOST, MAIL_PORT, MAIL_USER, MAIL_PASS, and MAIL_FROM in the backend environment."
            });
        }
        if (error.code === "MAIL_DELIVERY_FAILED") {
            console.error("Failed to deliver registration OTP:", error.cause || error);
            return res.status(502).json({ success: false, message: "Unable to resend verification email. Please try again." });
        }
        console.error("Failed to resend registration OTP:", error);
        return res.status(500).json({ success: false, message: "Unable to resend verification code. Please try again." });
    }
}

const verifyRegistrationOtp = async (req, res) => {
    try {
        const email = getEmailAddress(req.body?.email);
        const { otp } = req.body || {};
        if (!email || !validator.isEmail(email) || typeof otp !== "string" || !/^\d{6}$/.test(otp)) {
            return res.status(400).json({ success: false, message: "Enter a valid email and 6-digit code" });
        }
        if (!process.env.JWT_SECRET) {
            throw new Error("JWT secret is not configured");
        }

        const pending = await pendingRegistrationModel.findOne({ email });
        if (!pending) {
            return res.status(400).json({ success: false, message: "Verification code is invalid or expired. Please start again." });
        }
        if (pending.expiresAt <= new Date()) {
            await pendingRegistrationModel.deleteOne({ _id: pending._id });
            return res.status(400).json({ success: false, message: "Verification code expired. Please start again." });
        }
        if (pending.attempts >= REGISTRATION_OTP_MAX_ATTEMPTS) {
            await pendingRegistrationModel.deleteOne({ _id: pending._id });
            return res.status(429).json({ success: false, message: "Too many incorrect codes. Please start registration again." });
        }

        const submittedOtpHash = hashRegistrationOtp(email, otp);
        const storedOtpHash = Buffer.from(pending.otpHash, "hex");
        if (
            submittedOtpHash.length !== storedOtpHash.length ||
            !isSameHash(submittedOtpHash.toString("hex"), pending.otpHash)
        ) {
            const updatedPending = await pendingRegistrationModel.findOneAndUpdate(
                { _id: pending._id, attempts: { $lt: REGISTRATION_OTP_MAX_ATTEMPTS } },
                { $inc: { attempts: 1 } },
                { returnDocument: "after" }
            );
            if (updatedPending?.attempts >= REGISTRATION_OTP_MAX_ATTEMPTS) {
                await pendingRegistrationModel.deleteOne({ _id: pending._id });
                return res.status(429).json({ success: false, message: "Too many incorrect codes. Please start registration again." });
            }
            return res.status(400).json({ success: false, message: "Verification code is incorrect." });
        }

        const user = await userModel.create({
            name: pending.name,
            email: pending.email,
            password: pending.passwordHash
        });
        try {
            await pendingRegistrationModel.deleteOne({ _id: pending._id });
        } catch (cleanupError) {
            console.error("Failed to remove a completed pending registration:", cleanupError);
        }

        const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET);
        return res.json({
            success: true,
            token,
            user: { name: user.name, email: user.email, image: user.image },
            message: "Email verified and account created successfully."
        });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({ success: false, message: "An account with this email already exists. Please log in." });
        }
        console.error("Failed to verify registration OTP:", error);
        return res.status(500).json({ success: false, message: "Unable to verify your email. Please try again." });
    }
}

//API for user login
const loginUser = async (req, res) => {
    try {
        const { email, password } = req.body;
        const user = await userModel.findOne({ email });

        if(!user) {
            return res.json({ success: false, message: "User does not found" });
        }

        const isMatch = await bcrypt.compare(password, user.password);

        if(isMatch) {
            const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET);
            res.json({ success: true, token });
        }else {
            res.json({ success: false, message: "Invalid credentials" });
        }

    } catch (error) {
        console.error(error);
        res.json({ success: false, message: error.message });
    }
}

//API to get user profile data
const getProfile = async (req, res) => {
    try {
        const userData = await userModel.findById(req.userId).select("-password");
        if (!userData) {
            return res.status(404).json({ success: false, message: "User not found" });
        }
        res.json({success:true, user:userData});

    }catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: error.message });
    }
}

//API to update user profile data
const updateProfile = async (req, res) => {
    let imagePath;
    try {
        const { name, phone, address, dob, gender } = req.body;
        const imageFile = req.file;

        if (!name?.trim() || !phone?.trim() || !address || !dob || !gender) {
            return res.json({success:false, message:"Data missing"});
        }

        let normalizedAddress = address;
        if (typeof address === "string") {
            try {
                normalizedAddress = JSON.parse(address);
            } catch {
                normalizedAddress = { line1: address, line2: "" };
            }
        }

        const updateData = {
            name: name.trim(),
            phone: phone.trim(),
            address: normalizedAddress,
            dob,
            gender
        };

        if (imageFile) {
            const imageFilename = `${randomUUID()}${imageExtensions[imageFile.mimetype]}`;
            imagePath = path.join(uploadsDirectory, imageFilename);
            await writeFile(imagePath, imageFile.buffer, { flag: "wx" });
            updateData.image = `${req.protocol}://${req.get("host")}/uploads/${imageFilename}`;
        }

        const updatedUser = await userModel
            .findByIdAndUpdate(req.userId, updateData, { returnDocument: "after", runValidators: true })
            .select("-password");
        if (!updatedUser) {
            return res.status(404).json({ success: false, message: "User not found" });
        }

        res.json({success:true, message:"Profile Updated", user:updatedUser});
    }catch (error) {
        if (imagePath) {
            try {
                await unlink(imagePath);
            } catch (cleanupError) {
                if (cleanupError.code !== "ENOENT") {
                    console.error("Failed to remove an unclaimed profile image:", cleanupError);
                }
            }
        }
        console.error(error);
        res.status(500).json({ success: false, message: error.message });
    }
}

//API to book appointment
const bookAppointment = async (req,res)=>{
    let bookedDocId;
    let bookedSlotPath;
    let bookedSlotTime;
    try{
        const {docId, slotDate, slotTime} = req.body;
        const userId = req.userId;

        if (!docId || !slotDate || !slotTime) {
            return res.status(400).json({success:false, message:"Doctor, date, and time are required"});
        }

        const slotPath = `slots_booked.${slotDate}`;
        const docData = await doctorModel.findOneAndUpdate(
            {
                _id: docId,
                avilable: true,
                [slotPath]: { $ne: slotTime }
            },
            { $addToSet: { [slotPath]: slotTime } },
            { returnDocument: "after" }
        ).select("-password");

        if (!docData) {
            const existingDoctor = await doctorModel.findById(docId).select("avilable");
            if (!existingDoctor) {
                return res.status(404).json({success:false, message:"Doctor not found"});
            }
            return res.status(409).json({
                success:false,
                message: existingDoctor.avilable ? "slot not available" : "Doctor not available"
            });
        }

        bookedDocId = docData._id;
        bookedSlotPath = slotPath;
        bookedSlotTime = slotTime;
        const userData = await userModel.findById(userId).select("-password").lean();
        if (!userData) {
            await doctorModel.findByIdAndUpdate(bookedDocId, { $pull: { [bookedSlotPath]: bookedSlotTime } });
            bookedDocId = null;
            return res.status(404).json({success:false, message:"User not found"});
        }

        const appointmentData={
            UserId: userId,
            docId,
            userData,
            docData: docData.toObject(),
            amount:docData.fees,
            slotTime,
            slotDate,
            date:new Date()
        }

        const newAppointment = new appointmentModel(appointmentData);
        await newAppointment.save();
        bookedDocId = null;

        res.json({success:true,message:'Appointment booked successfully', appointment:newAppointment});

    }catch(error){
        if (bookedDocId && bookedSlotPath && bookedSlotTime) {
            try {
                await doctorModel.findByIdAndUpdate(bookedDocId, {
                    $pull: { [bookedSlotPath]: bookedSlotTime }
                });
            } catch (rollbackError) {
                console.error("Failed to release appointment slot after booking error:", rollbackError);
            }
        }
        console.error(error);
        res.status(500).json({success: false, message: error.message});
    }
}

const getUserAppointments = async (req, res) => {
    try {
        const appointments = await appointmentModel
            .find({ UserId: req.userId })
            .sort({ date: -1 })
            .lean();

        res.json({ success: true, appointments });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: error.message });
    }
}

const cancelAppointment = async (req, res) => {
    try {
        const { appointmentId } = req.body;
        if (typeof appointmentId !== "string" || !/^[a-f\d]{24}$/i.test(appointmentId)) {
            return res.status(400).json({ success: false, message: "A valid appointment ID is required" });
        }

        const appointment = await appointmentModel.findOneAndUpdate(
            { _id: appointmentId, UserId: req.userId, canclelled: false },
            { $set: { canclelled: true } },
            { returnDocument: "after" }
        );

        if (!appointment) {
            return res.status(404).json({ success: false, message: "Appointment not found or already cancelled" });
        }

        try {
            await doctorModel.findByIdAndUpdate(appointment.docId, {
                $pull: { [`slots_booked.${appointment.slotDate}`]: appointment.slotTime }
            });
        } catch (error) {
            try {
                await appointmentModel.findOneAndUpdate(
                    { _id: appointment._id, UserId: req.userId, canclelled: true },
                    { $set: { canclelled: false } }
                );
            } catch (rollbackError) {
                console.error("Failed to restore appointment after cancellation error:", rollbackError);
            }
            throw error;
        }

        res.json({ success: true, message: "Appointment cancelled successfully" });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: error.message });
    }
}

const getRazorpayInstance = () => {
    const keyId = process.env.RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    if (!keyId || !keySecret) {
        throw new Error("Razorpay credentials are not configured");
    }

    return new Razorpay({ key_id: keyId, key_secret: keySecret });
}

//API to make payment of appointment using razorpay
const paymentRazorpay = async (req, res) => {
    try {
        const { appointmentId } = req.body;
        if (typeof appointmentId !== "string" || !/^[a-f\d]{24}$/i.test(appointmentId)) {
            return res.status(400).json({ success: false, message: "A valid appointment ID is required" });
        }

        const appointmentData = await appointmentModel.findOne({
            _id: appointmentId,
            UserId: req.userId
        });
        if (!appointmentData || appointmentData.canclelled) {
            return res.status(404).json({ success: false, message: "Appointment cancelled or not found" });
        }
        if (appointmentData.payment) {
            return res.status(409).json({ success: false, message: "Appointment is already paid" });
        }

        const keyId = process.env.RAZORPAY_KEY_ID;
        const order = await getRazorpayInstance().orders.create({
            amount: Math.round(appointmentData.amount * 100),
            currency: process.env.CURRENCY || "INR",
            receipt: appointmentId,
            notes: { appointmentId }
        });

        const updatedAppointment = await appointmentModel.findOneAndUpdate(
            { _id: appointmentId, UserId: req.userId, canclelled: false, payment: false },
            { $set: { razorpayOrderId: order.id } },
            { returnDocument: "after" }
        );
        if (!updatedAppointment) {
            return res.status(409).json({ success: false, message: "Appointment is no longer available for payment" });
        }

        return res.json({ success: true, order, keyId });
    } catch (error) {
        console.error("Failed to create Razorpay order:", error);
        return res.status(500).json({ success: false, message: error.message });
    }
}

const verifyRazorpayPayment = async (req, res) => {
    try {
        const { appointmentId, razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;
        if (
            typeof appointmentId !== "string" || !/^[a-f\d]{24}$/i.test(appointmentId) ||
            typeof razorpay_order_id !== "string" ||
            typeof razorpay_payment_id !== "string" ||
            typeof razorpay_signature !== "string" || !/^[a-f\d]{64}$/i.test(razorpay_signature)
        ) {
            return res.status(400).json({ success: false, message: "Invalid Razorpay payment details" });
        }

        const keySecret = process.env.RAZORPAY_KEY_SECRET;
        if (!keySecret) {
            throw new Error("Razorpay credentials are not configured");
        }

        const expectedSignature = createHmac("sha256", keySecret)
            .update(`${razorpay_order_id}|${razorpay_payment_id}`)
            .digest("hex");
        const expectedSignatureBuffer = Buffer.from(expectedSignature, "hex");
        const receivedSignatureBuffer = Buffer.from(razorpay_signature, "hex");
        if (
            expectedSignatureBuffer.length !== receivedSignatureBuffer.length ||
            !timingSafeEqual(expectedSignatureBuffer, receivedSignatureBuffer)
        ) {
            return res.status(400).json({ success: false, message: "Payment verification failed" });
        }

        const appointment = await appointmentModel.findOne({
            _id: appointmentId,
            UserId: req.userId,
            razorpayOrderId: razorpay_order_id,
            canclelled: false
        });
        if (!appointment) {
            return res.status(404).json({ success: false, message: "Appointment not found or cancelled" });
        }

        if (appointment.payment) {
            return res.json({ success: true, message: "Payment verified successfully" });
        }

        const updatedAppointment = await appointmentModel.findOneAndUpdate(
            {
                _id: appointmentId,
                UserId: req.userId,
                razorpayOrderId: razorpay_order_id,
                canclelled: false,
                payment: false
            },
            { $set: { payment: true, razorpayPaymentId: razorpay_payment_id } },
            { returnDocument: "after" }
        );
        if (!updatedAppointment) {
            return res.status(409).json({ success: false, message: "Appointment changed before payment could be confirmed" });
        }

        let emailSent = false;
        try {
            const user = await userModel.findById(req.userId).select("name email").lean();
            if (!user?.email) {
                throw new Error("Patient email address is not available");
            }

            await sendAppointmentConfirmation({
                email: user.email,
                name: user.name,
                appointment: updatedAppointment
            });
            emailSent = true;
        } catch (emailError) {
            console.error("Payment verified, but appointment confirmation email failed:", emailError.cause || emailError);
        }

        return res.json({
            success: true,
            emailSent,
            message: emailSent
                ? "Payment successful. Your confirmation email has been sent."
                : "Payment successful, but we couldn't send the confirmation email."
        });
    } catch (error) {
        console.error("Failed to verify Razorpay payment:", error);
        return res.status(500).json({ success: false, message: error.message });
    }
}

//API to get all appointment list
const appointmentAdmin = async (req, res) => {
    try {
        const appointments = await appointmentModel
            .find({})
            .sort({ date: -1 })
            .lean();

        return res.json({ success: true, appointments });
    } catch (error) {
        console.error("Failed to fetch all appointments:", error);
        return res.status(500).json({ success: false, message: "Unable to load appointments" });
    }
}

export {
    requestRegistrationOtp,
    resendRegistrationOtp,
    verifyRegistrationOtp,
    loginUser,
    getProfile,
    updateProfile,
    bookAppointment,
    getUserAppointments,
    cancelAppointment,
    paymentRazorpay,
    verifyRazorpayPayment,
    appointmentAdmin
};