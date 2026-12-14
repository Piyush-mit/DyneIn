import type { Response } from "express";
import type { AuthRequest } from "../middlewares/auth.ts";
import { Restaurant } from "../models/Restaurant.ts";
import { Booking } from "../models/Bookings.ts";

// Create a new booking
// POST /api/bookings
// @access Private
export const createBooking = async (req: AuthRequest, res: Response) => {
    try {
        const { restaurantId, date, time, guests, occasion, specialRequests } = req.body;
        
        if (!restaurantId || !date || !time || !guests) {
            return res.status(400).json({
                message: "Please provide required details"
            })
        }

        // check restaurant
        const restaurant = await Restaurant.findById(restaurantId)

        if (!restaurant) {
            return res.status(400).json({
                message: "Restaurant not found"
            })
        }

        // check restaurant is approved
        if (restaurant.status != "approved") {
            return res.status(400).json({
                message: "Reservations for this restaurant are not open yet"
            })
        }

        // verify avaialability
        const requestedGuests = Number(guests)

        const existingBookings = await Booking.find({
            restaurant: restaurantId,
            date: new Date(date),
            time,
            status: "confirmed"
        })

        const bookedSeats = existingBookings.reduce((sum, booking) => sum + booking.guests, 0)

        const totalSeats = restaurant.totalSeats || 20;

        const availableSeats = totalSeats - bookedSeats;

        if (requestedGuests > availableSeats) {
            return res.status(400).json({
                message: `Unable to reserve seats. Only ${availableSeats} seats are available for this time slot.`
            })
        }
        const booking = await Booking.create({
            user: req.user?._id,
            restaurant: restaurantId,
            date: new Date(date),
            time,
            guests: Number(guests),
            occasion,
            specialRequests,
            status: "confirmed"
        })

        // populate restaurant info before returning
        const populatedBooking = await booking.populate("restaurant", "name location image address")

        return res.status(201).json({
            message: "Completed booking"
        })

    } catch (error: any) {
        console.error(error.message)
        return res.status(400).json({
            message: "Failed to create booking"
        })
    }
}

// Get users bookings
// GET /api/bookings/my
// @access Private
export const getMyBookings = async (req: AuthRequest, res: Response) => {
    try {
        const bookings = await Booking.find({
            user: req.user?._id
        }).populate("restaurant", "name location image address slug").sort({ date: -1, time: -1 })

        return res.json(bookings)
    } catch (error: any) {
        console.error(error.message)
        return res.status(400).json({
            message: "Failed to get bookings"
        })
    }
}

// Booking cancellation
// PUT /api/bookings/:id/cancel
// @access Private
export const cancelBooking = async (req: AuthRequest, res: Response) => {
    try {
        const booking = await Booking.findById(req.params.id)

        if (!booking) {
            return res.status(404).json({
                message: "Booking not found"
            })
        }

        // verify user owns this booking
        if (booking.user.toString() != req.user?._id.toString()) {
            return res.status(401).json({
                message: "Not authorized to cancel this booking"
            })
        }

        // now cancel
        booking.status = "cancelled"
        await booking.save()

        const populatedBooking = await booking.populate("restaurant", "name location image address")

        return res.json(populatedBooking)

    } catch (error: any) {
        console.error(error.message)
        return res.status(400).json({
            message: "Failed to get Bookings"
        })
    }
}