import type { Request, Response } from "express";
import { Restaurant } from "../models/Restaurant.ts";
import jwt from "jsonwebtoken"
import { User } from "../models/User.ts";
import { Booking } from "../models/Bookings.ts";

// GET RESTAURANTS
// GET/api/restaurants
export const getRestaurants = async (req: Request, res: Response) => {
    try {
        const { search, priceRange, rating, location, sort } = req.query;

        const queryObject: any = { status: "approved" };

        if (search) {
            queryObject.$or = [
                { name: { $regex: search, $options: "i" } },
                { tags: { $regex: search, $options: "i" } },
                { location: { $regex: search, $options: "i" } },
            ]
        }

        if (priceRange) {
            const prices = Array.isArray(priceRange) ? priceRange : [priceRange]
            queryObject.priceRange = { $in: prices };
        }

        if (rating) {
            queryObject.rating = { $gte: parseFloat(rating as string) };
        }

        if (location) {
            queryObject.location = { $regex: location as string, $options: "i" };
        }

        // sorting
        let sortOption: any = { createdAt: -1 }
        if (sort == "rating") {
            sortOption = { rating: -1 }
        } else if (sort == "price_low") {
            sortOption = { priceRange: 1 }
        } else if (sort == "price_high") {
            sortOption = { priceRange: -1 }
        }

        const restaurant = await Restaurant.find(queryObject).sort(sortOption)

        return res.json(restaurant)
    } catch (error: any) {
        console.error("Search restaurant error", error)
        res.status(400).json({
            message: error.message
        })
    }
}

// GET FEATURED AND EXCLUSIVE RESTAURANTS
// GET/api/restaurants/featured
export const getFeaturedRestaurants = async (req: Request, res: Response) => {
    try {
        const featured = await Restaurant.find({
            status: "approved",
            $or: [{ featured: true }, { exclusive: true }]
        }).limit(6)

        res.json(featured)
    } catch (error: any) {
        console.error("Get featured restaurant error", error)
        res.status(500).json({
            message: "Server error"
        })
    }
}

// GET RESTAURANTS BY SLUG  
// GET/api/restaurants/:slug
export const getRestaurantBySlug = async (req: Request, res: Response) => {
    try {
        const restaurant = await Restaurant.findOne({slug : req.params.slug})

        if(!restaurant){
            return res.status(404).json({
                message: "Restaurant not found"
            })
        }

        // if not approved verify authorization
        if(restaurant.status != "approved"){
            let isAuthorized = false ;
            if(req.headers.authorization && req.headers.authorization.startsWith("Bearer")){
                try {
                    const token = req.headers.authorization.split(" ")[1];
                    const decoded = jwt.verify(token! , process.env.JWT_SECRET as string) as {id : string}
                    const user = await User.findById(decoded.id)

                    if(user && (user.role == "admin" || (user.role == "owner" && restaurant.owner.toString() == user._id.toString()))){
                        isAuthorized = true ;
                    }

                    if(!isAuthorized){
                        return res.status(404).json({
                            message: "Restaurant not found or pending approval"
                        })
                    }
                } catch (error) {
                    // ignore token verify error
                }
            }
        }

        res.json(restaurant)
    } catch (error: any) {
        console.error(error)
        res.status(400).json({
            message: error.message
        })
    }
}

// GET DYNAMIC SEAT AVAILABILITY FOR SLOTS AT RESTAURANTS
// GET/api/restaurants/:id/availability
export const getRestaurantAvailability = async (req: Request, res: Response) => {
    try {
        const { date } = req.query ;
        if(!date){
            return res.status(400).json({
                message : "Please provide a date"
            })
        }

        const restaurant = await Restaurant.findById(req.params.id)

        if(!restaurant){
            return res.status(404).json({
                message: "Restaurant not found"
            })
        }

        const bookingDate = new Date(date as string)
        // get all active booking on this date
        const bookings = await Booking.find({
            restaurant: restaurant._id,
            date: bookingDate,
            status: "confirmed",
        })

        const availability = restaurant.availableSlots.map((slot) =>{

            const bookedSeats = bookings.filter((b)=>b.time == slot).reduce((sum , booking) => sum + booking.guests , 0)

            const totalSeats = restaurant.totalSeats || 20 
            const availableSeats = Math.max(0,totalSeats - bookedSeats)

            return {
                time: slot,
                availableSeats,
                isAvailable: availableSeats > 0
            }
        })
        
        res.json(availability)
    } catch (error: any) {
        console.error(error)
        res.status(400).json({
            message: error.message
        })
    }
}