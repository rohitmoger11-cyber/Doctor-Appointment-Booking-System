import dns from "node:dns";
import mongoose from "mongoose";

const connectDB = async () => {
    dns.setServers(["1.1.1.1", "8.8.8.8"]);

    mongoose.connection.on("connected", () => {
        console.log("MongoDB connected successfully");
    });

    await mongoose.connect(`${process.env.MONGODB_URI}/HealthHub`);
};

export default connectDB;