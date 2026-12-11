import type { NextFunction, Request, Response } from "express";
import { User, type IUser } from "../models/User.ts";
import jwt from "jsonwebtoken";

export interface AuthRequest extends Request {
    user?: IUser,
}

export const protect = async (req: AuthRequest, res: Response, next: NextFunction) => {
    let token;
    if (req.headers.authorization && req.headers.authorization.startsWith("Bearer")) {
        try {
            // Get token from header
            token = req.headers.authorization.split(" ")[1];

            // verify token
            const decoded = jwt.verify(token!, process.env.JWT_SECRET!) as { id: string }

            // Get user from token
            const user = await User.findById(decoded.id).select("-password")

            if (!user) {
                return res.status(401).json({
                    message: "User not found"
                })
            }

            req.user = user
            next()
        } catch (error: any) {
            console.error("Auth middleware error", error)
            return res.status(401).json({
                message: "Token authorization failed"
            })
        }
    }

    if (!token) {
        res.status(401).json({
            message: "No token found"
        })
    }
}

export const adminOnly = (req: AuthRequest, res: Response, next: NextFunction) => {
    if (req.user && req.user.role == "admin") {
        next();
    } else {
        res.status(403).json({
            message: "Access denied , admin role required"
        })
    }
}

export const ownerOnly = (req: AuthRequest, res: Response, next: NextFunction) => {
    if (req.user && (req.user.role == "owner" || req.user.role == "admin")) {
        next();
    } else {
        res.status(403).json({
            message: "Access denied , owner or admin role required"
        })
    }
}