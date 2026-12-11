import { Router } from "express";
import { getMe, loginUser, registerUser } from "../controllers/authController.ts";
import { protect } from "../middlewares/auth.ts";

const authRouter = Router()

authRouter.post("/register", registerUser)
authRouter.post("/login", loginUser)
authRouter.get("/me", protect, getMe)

export default authRouter;