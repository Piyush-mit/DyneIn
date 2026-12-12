import "dotenv/config";
import express, { type NextFunction, type Request, type Response } from 'express';
import cors from "cors";
import connectDB from "./config/db.ts";
import authRouter from "./routes/AuthRoutes.ts";
import restaurantRouter from "./routes/RestaurantRoutes.ts";
import bookingRouter from "./routes/BookingRoutes.ts";
import ownerRouter from "./routes/OwnerRoutes.ts";
import adminRouter from "./routes/AdminRoutes.ts";

const app = express();
await connectDB();

// Middleware
app.use(cors())
app.use(express.json());

const port = process.env.PORT || 5000;

app.get('/', (req: Request, res: Response) => {
    res.send('Server is Live!');
});


app.use("/api/auth", authRouter)
app.use("/api/restaurants", restaurantRouter)
app.use("/api/bookings", bookingRouter)
app.use("/api/owner", ownerRouter)
app.use("/api/admin", adminRouter)

// Global error handler
app.use((err: Error, req: Request, res: Response, next: NextFunction) => {
    console.error("Unhandled error :", err)
    res.status(500).json({
        message: err.message || "Internal server error",
        stack: process.env.NODE_ENV == "production" ? undefined : err.stack
    })
})

app.listen(port, () => {
    console.log(`Server is running at http://localhost:${port}`);
});