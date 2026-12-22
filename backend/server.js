import express from "express"
import cors from "cors"
import dotenv from "dotenv"
import pool from "./config/db.js"
import authRoutes from "./routes/auth.routes.js"
import userRoutes from "./routes/user.routes.js"
import groupRoutes from "./routes/group.routes.js"
import assignmentRoutes from "./routes/assignment.routes.js"

dotenv.config()

const app = express()

app.use(cors({
    origin: [
        "https://assignment-management-beta.vercel.app",
        "http://localhost:5173"
    ],
    credentials: true
}))

app.use(express.json())

app.use("/api/auth", authRoutes)
app.use("/api/users",userRoutes)
app.use("/api/groups", groupRoutes)
app.use("/api/assignments", assignmentRoutes)

app.get("/", (req,res) => {
    res.status(200).json({
        message: "Api running"
    })
})

app.get("/api/health", async (req, res) => {
    try {
        const result = await pool.query("SELECT NOW() AS database_time")

        res.status(200).json({
            success: true,
            message: "Database connected successfully!",
            databaseTime: result.rows[0].database_time
        })
        
    } catch (error) {
        console.error("Database healthcheck failed", error.message)
        res.status(500).json({
            success: false,
            message: "Database connection failed"
        })
    }
})

const PORT = process.env.PORT || 8000

app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
})