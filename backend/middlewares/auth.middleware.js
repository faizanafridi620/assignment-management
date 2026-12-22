import jwt from "jsonwebtoken"

export const authenticateUser = (req, res, next) => {
    try {
        const authHeader = req.headers.authorization

        if(!authHeader || authHeader.startsWith("Bearer Token")){
            return res.status(401).json({
                success: false,
                message: "Authorization token is required"
            })
        }

        const token = authHeader.split(" ")[1]

        const decoded = jwt.verify(token, process.env.JWT_SECRET)

        req.user = {
            id: decoded.id,
            role: decoded.role
        }

        next()
        
    } catch (error) {
        console.error(error)
        return res.status(401).json({
            success: false,
            message: "Invalid token"
        })
    }
}

export const authorizerole = (...allowedRoles) => {
    return (req, res, next) => {
        if(!req.user){
             return res.status(401).json({
                success: false,
                message: "Please authenticate first"
            });
        }

         if (!allowedRoles.includes(req.user.role)) {
            return res.status(403).json({
                success: false,
                message: "You are not authorized to access this resource."
            });
        }

        next()
    }
}