import doctorModel from "../models/doctorModel.js";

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

export { getDoctors, changeAvailability }