import type { Response } from "express";
import type { AuthRequest } from "../middlewares/auth.ts";
import { Restaurant } from "../models/Restaurant.ts";
import { User } from "../models/User.ts";
import { Booking } from "../models/Bookings.ts";

// get all restaurant for admin management
// GET /api/admin/restaurants
export const getAllRestaurants = async (req: AuthRequest, res: Response) => {
    try {
        const restaurants = await Restaurant.find({}).populate("owner", "name email phone").sort({ createdAt: -1 })

        return res.json(restaurants)
    } catch (error: any) {
        console.error(error.message)
        return res.status(400).json({
            message: "Failed to retrieve all restaurants"
        })
    }
}

// approve or reject restaurant profile
// PUT /api/admin/restaurants/:id/approve
export const approveRestaurant = async (req: AuthRequest, res: Response) => {
    try {
        const {status} = req.body;
        console.log(status)
        if (!status || !["approved", "rejected", "pending"].includes(status)) {
            return res.status(400).json({
                message: "Invalid approval status"
            })
        }

        const restaurant = await Restaurant.findById(req.params.id)

        if (!restaurant) return res.status(404).json({
            message: "Restaurant profile not found"
        })

        restaurant.status = status
        await restaurant.save()

        return res.json(restaurant)

    } catch (error: any) {
        console.error(error.message)
        return res.status(400).json({
            message: "Failed to retrieve all restaurants"
        })
    }
}

// get system statistics
// GET /api/admin/stats
export const getAdminStats = async (req: AuthRequest, res: Response) => {
    try {
        const totalUsers = await User.countDocuments({ role: "user" });
        const totalOwners = await User.countDocuments({ role: "owner" });

        const totalBookings = await Booking.countDocuments({})
        const totalRestaurants = await Restaurant.countDocuments({})

        // latest 10 bookings
        const latestBookings = await Booking.find({}).populate("user", "name email").populate("restaurant", "name").sort({ createdAt: -1 }).limit(10)

        return res.json({
            users: {
                totalUsers,
                totalOwners,
                total: totalUsers + totalOwners
            },
            restaurants: {
                total: totalRestaurants,
            },
            bookings: {
                total: totalBookings,
            },
            latestBookings
        })


    } catch (error: any) {
        console.error(error.message)
        return res.status(400).json({
            message: "Failed to retrieve all restaurants"
        })
    }
}

