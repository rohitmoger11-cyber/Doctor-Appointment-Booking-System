import express from 'express';
import {addDoctor, allDoctors, loginAdmin, cancelAppointmentAdmin, dashboardAdmin} from '../controllers/adminController.js';
import upload from '../middlewares/multer.js';
import authAdmin from '../middlewares/authAdmin.js';
import { changeAvailability } from '../controllers/doctorController.js';
import { appointmentAdmin } from '../controllers/userController.js';

const adminRouter = express.Router();

adminRouter.post('/add-doctor', authAdmin, upload.single('image'), addDoctor);
adminRouter.post('/login', loginAdmin);
adminRouter.post('/dashboard', authAdmin, dashboardAdmin);
adminRouter.post('/all-doctors', authAdmin, allDoctors);
adminRouter.post('/all-appointments', authAdmin, appointmentAdmin);
adminRouter.post('/cancel-appointment', authAdmin, cancelAppointmentAdmin);
adminRouter.post('/change-availability', authAdmin, changeAvailability);

export default adminRouter;