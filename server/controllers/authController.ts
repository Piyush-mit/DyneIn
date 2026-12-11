import type { Request, Response } from "express";
import jwt from "jsonwebtoken";
import { User } from "../models/User.ts";
import bcrypt from "bcrypt";
import type { AuthRequest } from "../middlewares/auth.ts";


// JWT token 
const generateToken = (id: string) => {
    return jwt.sign({ id }, process.env.JWT_SECRET as string, { expiresIn: "30d" })
}

// REGISTER USER
// POST /api/auth/register
export const registerUser = async (req: Request, res: Response) => {
    try {
        const { name, email, password, phone, role } = req.body;
        if (!name || !email || !password) {
            return res.status(400).json({
                message: "Please enter all required feilds"
            })
        }

        // check if user exist
        const userExists = await User.findOne({ email })
        if (userExists) {
            return res.status(400).json({
                message: "User already exists"
            })
        }

        // hash password
        const salt = await bcrypt.genSalt(10)
        const hashedPassword = await bcrypt.hash(password, salt)

        // create user
        const user = await User.create({
            name,
            email,
            password: hashedPassword,
            phone,
            role,
        })


        if (user) {
            res.status(201).json({
                _id: user._id,
                name: user.name,
                email: user.email,
                phone: user.phone,
                role: user.role,
                token: generateToken(user._id.toString())
            })
        } else {
            res.status(400).json({
                message: "Invalid user data"
            })
        }
    } catch (error: any) {
        console.error(error);
        res.status(400).json({
            message: error.message
        })
    }
}

// AUTHENTICATE USER AND GET TOKEN
// POST api/auth/login
export const loginUser = async (req: Request, res: Response) => {
    try {

        const { email, password } = req.body;
        if (!email || !password) {
            return res.status(400).json({
                message: "Please provide email and password"
            })
        }

        // check if user exist
        const user = await User.findOne({ email })
        if (!user) {
            return res.status(400).json({
                message: "Invalid email or password"
            })
        }

        // check password match

        const isMatch = await bcrypt.compare(password, user.password || " ")

        if (!isMatch) {
            res.status(401).json({
                message: "Invalid email or password"
            })

        } else {
            res.status(201).json({
                _id: user._id,
                name: user.name,
                email: user.email,
                phone: user.phone,
                role: user.role,
                token: generateToken(user._id.toString())
            })
        }
    } catch (error: any) {
        console.error(error);
        res.status(400).json({
            message: error.message
        })
    }
}

// GET USER PROFILE
// GET api/auth/me
// @access Private
export const getMe = async (req: AuthRequest, res: Response) => {
    try {
        if (!req.user) {
            return res.status(401).json({
                message: "Not authorized"
            })
        }
        res.json(req.user)
    } catch (error: any) {
        console.error(error);
        res.status(400).json({
            message: error.message
        })
    }
}