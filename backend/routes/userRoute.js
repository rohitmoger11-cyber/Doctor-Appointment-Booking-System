import express from "express";
import {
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
    verifyRazorpayPayment
} from "../controllers/userController.js";
import authUser from "../middlewares/authUser.js";
import upload from "../middlewares/multer.js";

const userRouter = express.Router();

userRouter.post("/register", requestRegistrationOtp);
userRouter.post("/resend-otp", resendRegistrationOtp);
userRouter.post("/verify-otp", verifyRegistrationOtp);
userRouter.post("/login", loginUser);

userRouter.get("/get-profile",authUser,getProfile);
userRouter.post("/update-profile", authUser, upload.single("image"), updateProfile);
userRouter.post("/book-appointment",authUser,bookAppointment)
userRouter.get("/my-appointments", authUser, getUserAppointments);
userRouter.post("/cancel-appointment", authUser, cancelAppointment);
userRouter.post("/payment-razorpay", authUser, paymentRazorpay);
userRouter.post("/verify-razorpay-payment", authUser, verifyRazorpayPayment);





export default userRouter;