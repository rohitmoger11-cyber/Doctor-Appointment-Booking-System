import validator from "validator"
import bcrypt from "bcrypt" 
import { randomUUID } from "node:crypto"
import { unlink, writeFile } from "node:fs/promises"
import path from "node:path"
import Doctor from "../models/doctorModel.js"
import jwt from 'jsonwebtoken'
import { imageExtensions, uploadsDirectory } from "../middlewares/multer.js"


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
export {addDoctor, loginAdmin, allDoctors}