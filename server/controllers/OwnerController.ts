import type { Response } from "express";
import type { AuthRequest } from "../middlewares/auth.ts";
import { Restaurant } from "../models/Restaurant.ts";
import { v2 as cloudinary } from "cloudinary"
import { Booking } from "../models/Bookings.ts";

// Helper function to upload buffer to cloudinary
const uploadToCludinary = (fileBuffer: Buffer): Promise<{ secure_url: string }> => {
    return new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream({
            folder: "DyneIn"
        }, (error, result) => {
            if (error) return reject(error)
            if (!result) return reject(new Error("Upload failed"))
            resolve({ secure_url: result.secure_url })
        })
        stream.end(fileBuffer)
    })
}


// GET owner's restaurants
// GET /api/owner/restaurant
export const getOwnerRestaurant = async (req: AuthRequest, res: Response) => {
    try {
        const restaurant = await Restaurant.findOne({
            owner: req.user?._id
        })

        if (!restaurant) {
            return res.status(200).json(null)
        }

        res.json(restaurant)

    } catch (error: any) {
        console.error(error.message)
        return res.status(400).json({
            message: "Failed to get owner's restaurants"
        })
    }
}

// Create owner's restaurants
// POST /api/owner/restaurant
export const createOwnerRestaurant = async (req: AuthRequest, res: Response) => {
    try {
        const existing = await Restaurant.findOne({
            owner: req.user?._id
        })
        if (existing) {
            return res.status(400).json({
                message: "Already have a restaurant"
            })
        }
        const { name, description, cuisine, priceRange, location, address, chef, tags, availableSlots, totalSeats } = req.body;

        if (!name || !description || !cuisine || !priceRange || !location || !address || !chef) {
            return res.status(400).json({
                message: "Please provide all required details"
            })
        }

        const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)+/g, "")

        const slugExist = await Restaurant.findOne({ slug })

        if (slugExist) {
            return res.status(400).json({
                message: "A restaurant with this name already exists"
            })
        }

        // handle image upload
        let imageUrl = "";
        if (req.file) {
            // handle image upload
            const result = await uploadToCludinary(req.file.buffer)

            imageUrl = result.secure_url
        }

        // setup parsed tags and slots
        const parsedTags = (typeof tags == "string" ? tags.split(",").map((t) => t.trim()) : tags) || [];

        const parsedSlots = (typeof availableSlots == "string" ? availableSlots.split(",").map((s) => s.trim()) : availableSlots) || ["17:00", "18:00", "19:00", "20:00", "21:00"]

        const restaurant = await Restaurant.create({
            name,
            slug,
            description,
            cuisine,
            priceRange,
            location,
            address,
            chef,
            image: imageUrl,
            tags: parsedTags,
            availableSlots: parsedSlots,
            totalSeats: totalSeats ? Number(totalSeats) : 20,
            owner: req.user?._id,
            status: "pending"
        })

        return res.status(201).json(restaurant)
    } catch (error: any) {
        console.error(error.message)
        return res.status(400).json({
            message: "Failed to create owner's restaurant"
        })
    }
}

// Update owner's restaurants
// PUT /api/owner/restaurant
export const updateOwnerRestaurant = async (req: AuthRequest, res: Response) => {
    try {
        const restaurant = await Restaurant.findOne({ owner: req.user?._id })

        if (!restaurant) {
            return res.status(400).json({
                message: "Restaurant not found"
            })
        }

        const { name, description, cuisine, priceRange, location, address, chef, tags, availableSlots, totalSeats } = req.body;

        if (name) restaurant.name = name
        if (description) restaurant.description = description
        if (cuisine) restaurant.cuisine = cuisine
        if (priceRange) restaurant.priceRange = priceRange
        if (location) restaurant.location = location
        if (address) restaurant.address = address
        if (chef) restaurant.chef = chef
        if (totalSeats) restaurant.totalSeats = totalSeats

        if (tags) restaurant.tags = (typeof tags == "string" ? tags.split(",").map((t) => t.trim()) : tags)

        if (availableSlots) restaurant.availableSlots = (typeof availableSlots == "string" ? availableSlots.split(",").map((s) => s.trim()) : availableSlots)

        // handle new image upload if any
        let imageUrl = "";
        if (req.file) {
            // handle image upload
            const result = await uploadToCludinary(req.file.buffer)
            restaurant.image = result.secure_url
        }

        const updated = await restaurant.save()
        return res.json(updated)

    } catch (error: any) {
        console.error(error.message)
        return res.status(400).json({
            message: "Failed to update owner's restaurant"
        })
    }
}

// Get bookings for owner's restaurants
// GET /api/owner/bookings
export const getOwnerBookings = async (req: AuthRequest, res: Response) => {
    try {
        const restaurant = await Restaurant.findOne({ owner: req.user?._id })

        if (!restaurant) return res.status(400).json({
            message: "Restaurant not found"
        })

        const bookings = await Booking.find({
            restaurant: restaurant._id
        }).populate("user", "name email phone").sort({ date: -1, time: -1 })

        res.json(bookings)

    } catch (error: any) {
        console.error(error.message)
        return res.status(400).json({
            message: "Failed to get bookings for owner"
        })
    }
}

// Update booking status
// PUT /api/owner/bookings/:id/status
export const updateBookingStatus = async (req: AuthRequest, res: Response) => {
    try {
        const status = req.body;
        if (!status || !["confirmed", "cancelled", "completed"].includes(status)) {
            return res.status(400).json({
                message: "Invalid status"
            })
        }

        const booking = await Booking.findById(req.params.id)

        if (!booking) {
            return res.status(404).json({
                message: "Booking not found"
            })
        }

        // verify booking belongs to owner
        const restaurant = await Restaurant.findById(booking.restaurant)
        if (!restaurant || restaurant.owner.toString() != req.user?._id.toString()) {
            return res.status(401).json({
                message: "Not authorized to manage this booking"
            })
        }

        booking.status = status
        await booking.save()

        res.json(booking)

    } catch (error: any) {
        console.error(error.message)
        return res.status(400).json({
            message: "Failed to update owner's restaurant"
        })
    }
}