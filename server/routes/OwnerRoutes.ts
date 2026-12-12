import { Router } from "express";
import { createOwnerRestaurant, getOwnerBookings, getOwnerRestaurant, updateBookingStatus, updateOwnerRestaurant } from "../controllers/OwnerController.ts";
import { ownerOnly, protect } from "../middlewares/auth.ts";
import upload from "../config/multer.ts";

const ownerRouter = Router()

ownerRouter.use(protect)
ownerRouter.use(ownerOnly)

ownerRouter.get("/restaurant", getOwnerRestaurant)
ownerRouter.post("/restaurant", upload.single("image"), createOwnerRestaurant)
ownerRouter.put("/restaurant", upload.single("image"), updateOwnerRestaurant)
ownerRouter.get("/bookings", getOwnerBookings)
ownerRouter.put("/bookings/:id/status", updateBookingStatus)

export default ownerRouter
