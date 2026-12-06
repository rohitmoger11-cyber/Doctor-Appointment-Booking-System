import doctorModel from "../models/doctorModel.js";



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

export { changeAvailability }