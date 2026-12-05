import User from '../models/User.js'
import jwt from 'jsonwebtoken'
import dotenv from "dotenv";
import bcrypt from 'bcrypt'
dotenv.config();
const createUser = async(req,res)=>{
    try{
        const {name, age, email, phone, password} = req.body;
        const salt = await bcrypt.genSalt();
        const hashedpassword = await bcrypt.hash(password,salt);
        const user = new User({
            name,
            age,
            email,
            phone,
            password: hashedpassword
        });
        await user.save();
        res.status(201).json(user)
    }
    catch(err){
        
        console.log("error",err);
        res.status(500).json({message:"server error"});
    }
}
const loginUser = async (req, res) => {
    try {
        const { email, password } = req.body;
        const user = await User.findOne({ email }).select("+password");
        if (!user) {
        return res.status(401).json({ message: "Invalid credentials" });
        }

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
        return res.status(401).json({ message: "Invalid credentials" });
        }
        const accessToken = jwt.sign(
            { id: user._id, role: user.role },
            process.env.ACCESS_TOKEN_SECRET,   
            { expiresIn: "15m" }
        );
        const refreshToken = jwt.sign(
            { id: user._id },
            process.env.REFRESH_TOKEN_SECRET,   
            { expiresIn: "7d" }
        );
        user.refreshTokens.push(refreshToken)
        await user.save()

        res.cookie("refreshToken", refreshToken, {
            httpOnly: true,
            sameSite: "strict",
            secure: process.env.NODE_ENV === "production",
            maxAge: 7 * 24 * 60 * 60 * 1000,
        });

        res.json({ message: "Login successful", accessToken : accessToken , user: { id: user._id, name: user.name, email:user.email } });

    } catch (err) {
        
        res.status(500).json({ message: "Server error" });
    }
}

const refreshUser = async (req, res) =>{
    try{
        const token = req.cookies.refreshToken;
        if (!token) {
            return res.status(401).json({ message: "No refresh token provided" });
        }
        const decoded = jwt.verify(token, process.env.REFRESH_TOKEN_SECRET);
        const user = await User.findById(decoded.id);

        if (!user || !user.refreshTokens.includes(token)) {
            return res.status(403).json({ message: "Invalid or revoked refresh token" });
        }
        user.refreshTokens = user.refreshTokens.filter((t) => t !== token);
        const newAccessToken = jwt.sign(
            { id: user._id, role: user.role },
            process.env.ACCESS_TOKEN_SECRET,
            { expiresIn: "15m" }
        );

        const newRefreshToken = jwt.sign(
            { id: user._id },
            process.env.REFRESH_TOKEN_SECRET,
            { expiresIn: "7d" }
        );

        user.refreshTokens.push(newRefreshToken);
        await user.save();

        res.cookie("refreshToken", newRefreshToken, {
            httpOnly: true,
            sameSite: "strict",
            secure: process.env.NODE_ENV === "production",
            maxAge: 7 * 24 * 60 * 60 * 1000,
        });

        return res.status(200).json({ accessToken: newAccessToken });
    } catch (err) {
        console.log(err);
        return res.status(403).json({ message: "Expired or invalid refresh token" });
        
    }
}
    

const logoutUser = async (req, res) =>{
    try {
        const token = req.cookies.refreshToken;

        if (token) {
            await User.updateOne(
                { refreshTokens: token },
                { $pull: { refreshTokens: token } }
            );
        }

        res.clearCookie("refreshToken", {
            httpOnly: true,
            sameSite: "strict",
            secure: process.env.NODE_ENV === "production",
        });

        return res.status(200).json({ message: "Logged out successfully" });
    } catch (err) {
        console.error("Logout error:", err);
        return res.status(500).json({ message: "Server error" });
    }

}
export default{
        loginUser,
        createUser,
        refreshUser,
        logoutUser
}