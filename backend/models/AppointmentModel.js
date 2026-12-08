import mongoose from "mongoose"

const appointmentSchema = new mongoose.Schema({
    UserId : {type: String, required: true},
    docId : {type: String, required: true},
    slotDate : {type: String, required: true},
    slotTime : {type: String, required: true},
    userData : {type: Object, required: true},
    docData : {type: Object, required: true},
    amount : {type: Number, required:true},
    date : {type: Date, required: true},
    canclelled : {type: Boolean, default: false},
    payment: {type: Boolean, default: false},
    razorpayOrderId: {type: String, default: ""},
    razorpayPaymentId: {type: String, default: ""},
    isCompleted: {type: Boolean,default:false}
})

const appointmentModel=mongoose.models.appointment || mongoose.model('appointment',appointmentSchema)

export default appointmentModel