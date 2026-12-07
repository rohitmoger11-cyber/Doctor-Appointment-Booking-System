import validator from "validator";
import bcrypt from "bcrypt";
import userModel from "../models/userModel.js";
import jwt from "jsonwebtoken";
import { randomUUID } from "node:crypto";
import { unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { imageExtensions, uploadsDirectory } from "../middlewares/multer.js";
import doctorModel from "../models/doctorModel.js";
import appointmentModel from "../models/AppointmentModel.js";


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
            .find({ UserId: req.userId, canclelled: false })
            .sort({ date: -1 })
            .lean();

        res.json({ success: true, appointments });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: error.message });
    }
}

export { registerUser, loginUser, getProfile, updateProfile, bookAppointment, getUserAppointments };