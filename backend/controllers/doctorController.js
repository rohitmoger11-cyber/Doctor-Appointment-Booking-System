import doctorModel from "../models/doctorModel.js";
import bcrypt from "bcrypt"
import jwt from 'jsonwebtoken'
import appointmentModel from "../models/AppointmentModel.js";


const getDoctors = async (req, res) => {
    try {
        const doctors = await doctorModel
            .find({})
            .select('name image speciality degree experience about avilable fees address')
            .lean();

        res.json({
            success: true,
            doctors: doctors.map(({avilable, ...doctor}) => ({
                ...doctor,
                available: avilable !== false
            }))
        });
    } catch (error) {
        console.error('Failed to fetch doctors:', error);
        res.status(500).json({success:false, message:"Unable to load doctors"})
    }
}

const changeAvailability = async (req, res) => {
    try {
        const {docId} = req.body;

        if (!docId) {
            return res.json({success:false, message:"Doctor ID is required"})
        }

        const docData = await doctorModel.findById(docId);
        if (!docData) {
            return res.json({success:false, message:"Doctor not found"})
        }

        await doctorModel.findByIdAndUpdate(docId, {avilable: !docData.avilable});
        res.json({success:true, message:"availability changed"})
    } catch (error) {
        console.error(error);
        res.json({success:false, message:error.message})
    }
}

// API for doctor login
const loginDoctor = async (req,res) => {
    try {
        const { email, password } = req.body;
        if (typeof email !== "string" || typeof password !== "string" || !email.trim() || !password) {
            return res.status(400).json({ success: false, message: "Email and password are required" });
        }

        const doctor = await doctorModel.findOne({ email: email.trim().toLowerCase() });
        if (!doctor || !(await bcrypt.compare(password, doctor.password))) {
            return res.status(401).json({ success: false, message: "Invalid credentials" });
        }

        if (!process.env.JWT_SECRET) {
            throw new Error("JWT secret is not configured");
        }

        const token = jwt.sign({ id: doctor._id.toString(), role: "doctor" }, process.env.JWT_SECRET);
        const doctorData = doctor.toObject();
        delete doctorData.password;

        return res.json({ success: true, token, doctor: doctorData });
    } catch (error) {
        console.error("Doctor login failed:", error);
        return res.status(500).json({ success: false, message: "Unable to log in" });
    }
}

const getDoctorAppointments = async (req, res) => {
    try {
        const appointments = await appointmentModel
            .find({ docId: req.doctorId })
            .sort({ slotDate: -1, slotTime: 1 })
            .lean();

        return res.json({ success: true, appointments });
    } catch (error) {
        console.error("Failed to fetch doctor appointments:", error);
        return res.status(500).json({ success: false, message: "Unable to load appointments" });
    }
}

const cancelDoctorAppointment = async (req, res) => {
    try {
        const { appointmentId } = req.body;
        if (typeof appointmentId !== "string" || !/^[a-f\d]{24}$/i.test(appointmentId)) {
            return res.status(400).json({ success: false, message: "A valid appointment ID is required" });
        }

        const appointment = await appointmentModel.findOneAndUpdate(
            { _id: appointmentId, docId: req.doctorId, canclelled: false, isCompleted: false },
            { $set: { canclelled: true } },
            { new: true }
        );
        if (!appointment) {
            return res.status(404).json({ success: false, message: "Appointment not found or cannot be cancelled" });
        }

        try {
            await doctorModel.findByIdAndUpdate(appointment.docId, {
                $pull: { [`slots_booked.${appointment.slotDate}`]: appointment.slotTime }
            });
        } catch (error) {
            try {
                await appointmentModel.findOneAndUpdate(
                    { _id: appointment._id, docId: req.doctorId, canclelled: true },
                    { $set: { canclelled: false } }
                );
            } catch (rollbackError) {
                console.error("Failed to restore appointment after doctor cancellation error:", rollbackError);
            }
            throw error;
        }

        return res.json({ success: true, message: "Appointment cancelled successfully" });
    } catch (error) {
        console.error("Failed to cancel doctor appointment:", error);
        return res.status(500).json({ success: false, message: "Unable to cancel appointment" });
    }
}

const completeDoctorAppointment = async (req, res) => {
    try {
        const { appointmentId } = req.body;
        if (typeof appointmentId !== "string" || !/^[a-f\d]{24}$/i.test(appointmentId)) {
            return res.status(400).json({ success: false, message: "A valid appointment ID is required" });
        }

        const appointment = await appointmentModel.findOneAndUpdate(
            { _id: appointmentId, docId: req.doctorId, canclelled: false, isCompleted: false },
            { $set: { isCompleted: true } },
            { new: true }
        );
        if (!appointment) {
            return res.status(404).json({ success: false, message: "Appointment not found or already completed" });
        }

        return res.json({ success: true, message: "Appointment completed successfully", appointment });
    } catch (error) {
        console.error("Failed to complete doctor appointment:", error);
        return res.status(500).json({ success: false, message: "Unable to complete appointment" });
    }
}

const getDoctorDashboard = async (req, res) => {
    try {
        const [appointments, patients, earnings, latestAppointments] = await Promise.all([
            appointmentModel.countDocuments({ docId: req.doctorId }),
            appointmentModel.distinct("UserId", { docId: req.doctorId }),
            appointmentModel.aggregate([
                { $match: { docId: req.doctorId, canclelled: false, isCompleted: true } },
                { $group: { _id: null, total: { $sum: "$amount" } } }
            ]),
            appointmentModel
                .find({ docId: req.doctorId })
                .sort({ date: -1 })
                .limit(5)
                .lean()
        ]);

        return res.json({
            success: true,
            dashData: {
                earnings: earnings[0]?.total || 0,
                currency: process.env.CURRENCY || "INR",
                appointments,
                patients: patients.length,
                latestAppointments
            }
        });
    } catch (error) {
        console.error("Failed to load doctor dashboard data:", error);
        return res.status(500).json({ success: false, message: "Unable to load dashboard data" });
    }
}

const getDoctorProfile = async (req, res) => {
    try {
        const doctor = await doctorModel
            .findById(req.doctorId)
            .select("name email image speciality degree experience about avilable fees address")
            .lean();

        if (!doctor) {
            return res.status(404).json({ success: false, message: "Doctor profile not found" });
        }

        return res.json({
            success: true,
            doctor,
            currency: process.env.CURRENCY || "INR"
        });
    } catch (error) {
        console.error("Failed to load doctor profile:", error);
        return res.status(500).json({ success: false, message: "Unable to load doctor profile" });
    }
}

const updateDoctorProfile = async (req, res) => {
    try {
        const { profile } = req.body;
        const editableFields = ["name", "speciality", "degree", "experience", "about", "fees", "address", "avilable"];

        if (!profile || typeof profile !== "object" || Array.isArray(profile)) {
            return res.status(400).json({ success: false, message: "Profile details are required" });
        }

        if (Object.keys(profile).some((field) => !editableFields.includes(field))) {
            return res.status(400).json({ success: false, message: "Profile contains unsupported fields" });
        }

        const updates = {};
        for (const field of editableFields) {
            if (!Object.prototype.hasOwnProperty.call(profile, field)) continue;

            if (field === "avilable") {
                if (typeof profile[field] !== "boolean") {
                    return res.status(400).json({ success: false, message: "Availability must be true or false" });
                }
                updates[field] = profile[field];
            } else if (field === "fees") {
                const fees = Number(profile[field]);
                if (profile[field] === "" || !Number.isFinite(fees) || fees < 0) {
                    return res.status(400).json({ success: false, message: "Appointment fee must be a non-negative number" });
                }
                updates[field] = fees;
            } else {
                if (typeof profile[field] !== "string" || !profile[field].trim()) {
                    return res.status(400).json({ success: false, message: `${field} is required` });
                }
                updates[field] = profile[field].trim();
            }
        }

        if (Object.keys(updates).length === 0) {
            return res.status(400).json({ success: false, message: "No profile details were provided" });
        }

        const doctor = await doctorModel
            .findByIdAndUpdate(req.doctorId, { $set: updates }, { new: true, runValidators: true })
            .select("name email image speciality degree experience about avilable fees address")
            .lean();

        if (!doctor) {
            return res.status(404).json({ success: false, message: "Doctor profile not found" });
        }

        return res.json({ success: true, message: "Profile updated successfully", doctor });
    } catch (error) {
        console.error("Failed to update doctor profile:", error);
        return res.status(500).json({ success: false, message: "Unable to update doctor profile" });
    }
}

export {
    getDoctors,
    changeAvailability,
    loginDoctor,
    getDoctorAppointments,
    cancelDoctorAppointment,
    completeDoctorAppointment,
    getDoctorDashboard,
    getDoctorProfile,
    updateDoctorProfile
}