import jwt from 'jsonwebtoken';

//user authentication middleware
const authUser = (req,res,next) => {
    try{
        const token = req.headers.token;
        if(!token){
            return res.status(401).json({success:false, message:"Not Authorized Login Again"})
        }
        const tokenDecode = jwt.verify(token, process.env.JWT_SECRET);
        if (!tokenDecode.id) {
            return res.status(401).json({success:false, message:"Not Authorized Login Again"})
        }
        req.userId = tokenDecode.id;
        next();
    }catch(error){
        console.error(error);
        res.status(401).json({success:false, message:"Not Authorized Login Again"});
    }
}

export default authUser
