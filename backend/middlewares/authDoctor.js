import jwt from "jsonwebtoken";

const authDoctor = (req, res, next) => {
    try {
        const token = req.headers.dtoken;
        if (!token) {
            return res.status(401).json({ success: false, message: "Not authorized. Please log in again." });
        }

        const decodedToken = jwt.verify(token, process.env.JWT_SECRET);
        if (!decodedToken.id || decodedToken.role !== "doctor") {
            return res.status(401).json({ success: false, message: "Not authorized. Please log in again." });
        }

        req.doctorId = decodedToken.id;
        return next();
    } catch (error) {
        console.error("Doctor authentication failed:", error);
        return res.status(401).json({ success: false, message: "Not authorized. Please log in again." });
    }
};

export default authDoctor;
