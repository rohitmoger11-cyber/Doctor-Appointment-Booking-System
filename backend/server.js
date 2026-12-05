import express from 'express';
import cors from 'cors';
import 'dotenv/config';
import connectDB from './configs/mongodb.js';
import connectCloudinary from './configs/cloudinary.js';
import adminRouter from './routes/adminRoute.js';


//app config
const app = express();
const port = process.env.PORT || 4000;
connectDB();
connectCloudinary();

//middleware
app.use(express.json());
app.use(cors());

// api endpoints
app.use('/api/admin', adminRouter);

app.get('/', (req, res) => {
    res.send('API WORKS');
})

app.listen(port, () => console.log("Server is running on port " ,    port));