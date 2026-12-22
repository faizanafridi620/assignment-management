import bcrypt from "bcryptjs"
import jwt from "jsonwebtoken"
import pool from "../config/db.js"

const generateToken = (user) => {
    return jwt.sign({
        id: user.id,
        role: user.role
    }, process.env.JWT_SECRET, {expiresIn: process.env.JWT_EXPIRES_IN || "1d"})

}

export const registerStudent = async (req,res) => {
    try {
        const { name, email, password } = req.body

        if(!name || !email || !password){
            return res.status(400).json({
                success: "false",
                message: "Name, Email and Password is required"
            })
        }

        if(password.length < 8){
            return res.status(400).json({
                success: false,
                message: "Password must be of 8 characters"
            })
        }

        const emailNormal = email.trim().toLowerCase()

        const existingUser = await pool.query("SELECT id from users WHERE email = $1",[emailNormal])

        if(existingUser.rows.length > 0){
            return res.status(409).json({
                success: false,
                message: "Email already exist"
            })
        }

        const hashedPassword = await bcrypt.hash(password, 10)

        const result = await pool.query(`Insert into users (name, email, password, role)
            Values ($1, $2, $3, 'STUDENT')
            Returning id, name, email, role, created_at`,[name.trim(), emailNormal, hashedPassword])

            const user = result.rows[0]
            const token = generateToken(user)

            return res.status(200).json({
                success: true,
                message: "Student registered successgully",
                token, 
                user
            })
    } catch (error) {
        console.error("Register Error", error)
        res.status(500).json({
            success: false,
            message: "Internal server error"
        })
    }
}

export const loginStudent = async (req, res) => {
    try {
        const { email, password } = req.body

        if(!email || !password) {
            return res.status(400).json({
                success: false,
                message: "Email and Password is required"
            })
        }

        const emailNormal = email.trim().toLowerCase()

        const result = await pool.query(
            "Select * from users where email = $1", [emailNormal]
        )

        if(result.rows.length === 0){
            return res.status(401).json({
                success: false,
                message: "Invalid email or password"
            })
        }

        const user = result.rows[0]
        
        const isPasswordCorrect = await bcrypt.compare(password, user.password)

        if(!isPasswordCorrect) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password"
            })
        }

        const token = generateToken(user)

        const { password: _, ...safeUser } = user

        return res.status(200).json(({
            success: true,
            message: "Login successful",
            token,
            user: safeUser
        }))

    } catch (error) {
        console.error("Login error", error)
        res.status(500).json({
            success: false,
            message: "Internal server error"
        })
    }
}