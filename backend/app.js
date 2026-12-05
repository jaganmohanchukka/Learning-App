import express from 'express';
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import userrouter from './routes/userroutes.js'
import courserouter from './routes/courseroutes.js'
import authrouter from './routes/authroutes.js'




dotenv.config()
const port =process.env.PORT || 3000;
const app =express();
app.use(cors());
mongoose.connect(process.env.MONGO_URL)
.then(()=>{
    console.log("connection sucessfull");
}).catch((err)=>{
    console.log("connerction error ",err);
})
cors({
    origin: "http://localhost:3000",
    credentials: true
})
app.use(express.json())
app.use(cookieParser())

app.use('/api/users', userrouter);
app.use('/api/courses', courserouter);
app.use('/api/auth', authrouter);
app.listen(port,()=>{
    console.log("server started",port)
})
