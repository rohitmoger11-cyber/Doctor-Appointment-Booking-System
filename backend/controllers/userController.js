import validator from "validator";
import bcrypt from "bcrypt";
import userModel from "../models/userModel.js";
import jwt from "jsonwebtoken";
import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { imageExtensions, uploadsDirectory } from "../middlewares/multer.js";
import doctorModel from "../models/doctorModel.js";
import appointmentModel from "../models/AppointmentModel.js";
import Razorpay from "razorpay"


// API to register user
const registerUser = async (req, res) => {
    try {

        const { name, email, password } = req.body;

        if(!name || !email || !password) {
            return res.json({ success: false, message: "Please fill all the fields" });
        }

        //validating email format
        if(!validator.isEmail(email)) {
            return res.json({ success: false, message: "Please enter a valid email" });
        }

        //Validating strong password
        if(password.length < 8) {
            return res.json({ success: false, message: "Enter a strong password" });
        }

        // Hashing user password
        const salt= await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        // Saving user to database
        const userData ={
            name,
            email,
            password: hashedPassword
        }

        // Here you would typically save userData to your database
        const newUser = new userModel(userData);
        const user=await newUser.save();

        // _id 
        const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET);

        res.json({ success: true, token });

    }catch (error) {
        console.error(error);
        res.json({ success: false, message: error.message });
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
            .findByIdAndUpdate(req.userId, updateData, { new: true, runValidators: true })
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
            { new: true }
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
            { new: true }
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
            { new: true }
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
            { new: true }
        );
        if (!updatedAppointment) {
            return res.status(409).json({ success: false, message: "Appointment changed before payment could be confirmed" });
        }

        return res.json({ success: true, message: "Payment verified successfully" });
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

export { registerUser, loginUser, getProfile, updateProfile, bookAppointment, getUserAppointments, cancelAppointment, paymentRazorpay, verifyRazorpayPayment, appointmentAdmin };