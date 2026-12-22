import express from "express"
import { authenticateUser, authorizerole } from "../middlewares/auth.middleware.js"

const router = express.Router()

router.get("/profile", authenticateUser, (req, res) => {
    res.status(200).json({
        success: true,
        message: "Profile created successfully"
    })  
})

router.get("/admin", authenticateUser, authorizerole("ADMIN"), (req, res) => {
    res.status(200).json({
        success: true,
        message: "Welcome Admin"
    })
})

export default router