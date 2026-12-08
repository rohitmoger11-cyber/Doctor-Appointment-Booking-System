import validator from "validator"
import bcrypt from "bcrypt" 
import { randomUUID } from "node:crypto"
import { unlink, writeFile } from "node:fs/promises"
import path from "node:path"
import Doctor from "../models/doctorModel.js"
import jwt from 'jsonwebtoken'
import { imageExtensions, uploadsDirectory } from "../middlewares/multer.js"
import appointmentModel from "../models/AppointmentModel.js"
import userModel from "../models/userModel.js"


//api for adding doctor
const addDoctor = async (req,res) => {
    let imagePath
    try{

        const {name, email, password, speciality, degree, experience,about, fees, address} = req.body;
        const image = req.file;

        // checking for all data to add doctor
        if(!name || !email || !password || !speciality || !degree || !experience || !about || !fees || !address || !image){
            return res.json({success:false, message:"Missing Details"})
        }

        //validating email
        if(!validator.isEmail(email)){
            return res.json({success:false, message:"Please enter a valid email"})
        }

        //validating strong password
        if(password.length<8){
            return res.json({success:false, message:"Password must be at least 8 characters long"})
        }

        //hashing doctor password
        const salt= await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        const imageFilename = `${randomUUID()}${imageExtensions[image.mimetype]}`
        imagePath = path.join(uploadsDirectory, imageFilename)
        await writeFile(imagePath, image.buffer, { flag: 'wx' })
        const imageUrl = `${req.protocol}://${req.get('host')}/uploads/${imageFilename}`

        const doctorData = {
            name,
            email,
            password: hashedPassword,
            speciality,
            degree,
            experience,
            about,
            fees,
            address:JSON.parse(address),
            date:Date.now(),
            image: imageUrl
        };

        const newDoctor = new Doctor(doctorData);
        await newDoctor.save();

        res.json({success:true, message:"Doctor added successfully"})
    }catch(error){   
        if (imagePath) {
            try {
                await unlink(imagePath)
            } catch (cleanupError) {
                if (cleanupError.code !== 'ENOENT') {
                    console.error('Failed to remove an unclaimed doctor image:', cleanupError)
                }
            }
        }
        console.log(error)
        res.json({success:false, message:error.message})     
    }
}

//api for admin login
const loginAdmin = async (req,res) => {
    try{
        const {email, password} = req.body;

        if(email === process.env.ADMIN_EMAIL && password === process.env.ADMIN_PASSWORD){
            const token= jwt.sign(email+password, process.env.JWT_SECRET)
            res.json({success:true, token})
        }else{
            res.json({success:false, message:"Invalid credentials"})
        }
    }catch(error){
        console.log(error)
        res.json({success:false, message:error.message})
    }
}

// API to get all doctors for admin dashboard
const allDoctors = async (req, res) => {
    try {

        const doctors = await Doctor.find().select('-password'); // Exclude password field
        res.json({ success: true, doctors });

    }catch(error){
        console.log(error)
        res.json({success:false, message:error.message})
    }
}

const cancelAppointmentAdmin = async (req, res) => {
    try {
        const { appointmentId } = req.body;
        if (typeof appointmentId !== "string" || !/^[a-f\d]{24}$/i.test(appointmentId)) {
            return res.status(400).json({ success: false, message: "A valid appointment ID is required" });
        }

        const appointment = await appointmentModel.findOneAndUpdate(
            { _id: appointmentId, canclelled: false },
            { $set: { canclelled: true } },
            { new: true }
        );
        if (!appointment) {
            return res.status(404).json({ success: false, message: "Appointment not found or already cancelled" });
        }

        try {
            await Doctor.findByIdAndUpdate(appointment.docId, {
                $pull: { [`slots_booked.${appointment.slotDate}`]: appointment.slotTime }
            });
        } catch (error) {
            try {
                await appointmentModel.findOneAndUpdate(
                    { _id: appointment._id, canclelled: true },
                    { $set: { canclelled: false } }
                );
            } catch (rollbackError) {
                console.error("Failed to restore appointment after admin cancellation error:", rollbackError);
            }
            throw error;
        }

        return res.json({ success: true, message: "Appointment cancelled successfully" });
    } catch (error) {
        console.error("Failed to cancel appointment as admin:", error);
        return res.status(500).json({ success: false, message: "Unable to cancel appointment" });
    }
}

const dashboardAdmin = async (req, res) => {
    try {
        const [doctors, appointments, patients, latestAppointments] = await Promise.all([
            Doctor.countDocuments(),
            appointmentModel.countDocuments({ canclelled: false }),
            userModel.countDocuments(),
            appointmentModel
                .find({ canclelled: false })
                .sort({ date: -1 })
                .limit(5)
                .lean()
        ]);

        return res.json({
            success: true,
            dashData: { doctors, appointments, patients, latestAppointments }
        });
    } catch (error) {
        console.error("Failed to load admin dashboard data:", error);
        return res.status(500).json({ success: false, message: "Unable to load dashboard data" });
    }
}

export {addDoctor, loginAdmin, allDoctors, cancelAppointmentAdmin, dashboardAdmin}