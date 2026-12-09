import express from 'express';
import {
    getDoctors,
    loginDoctor,
    getDoctorAppointments,
    cancelDoctorAppointment,
    completeDoctorAppointment,
    getDoctorDashboard,
    getDoctorProfile,
    updateDoctorProfile
} from '../controllers/doctorController.js';
import authDoctor from '../middlewares/authDoctor.js';

const doctorRouter = express.Router();

doctorRouter.get('/list', getDoctors);
doctorRouter.post('/login',loginDoctor)
doctorRouter.get('/dashboard', authDoctor, getDoctorDashboard);
doctorRouter.get('/profile', authDoctor, getDoctorProfile);
doctorRouter.patch('/profile', authDoctor, updateDoctorProfile);
doctorRouter.get('/appointments', authDoctor, getDoctorAppointments);
doctorRouter.post('/cancel-appointment', authDoctor, cancelDoctorAppointment);
doctorRouter.post('/complete-appointment', authDoctor, completeDoctorAppointment);

export default doctorRouter;