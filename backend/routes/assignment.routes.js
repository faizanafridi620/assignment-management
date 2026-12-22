import express from "express"
import { createAssignment, getStudentAssignments, confirmAssignmentSubmission, getAllAssignments, getAssignmentSubmissions } from "../controllers/assignment.controllers.js"
import { authenticateUser, authorizerole } from "../middlewares/auth.middleware.js"

const router = express.Router()

router.post("/", authenticateUser, authorizerole("ADMIN"), createAssignment)
router.get("/student", authenticateUser, authorizerole("STUDENT"), getStudentAssignments)
router.post("/:assignmentId/confirm", authenticateUser, authorizerole("STUDENT"), confirmAssignmentSubmission)
router.get("/", authenticateUser, authorizerole("ADMIN"), getAllAssignments)
router.get("/:assignmentId/submissions", authenticateUser, authorizerole("ADMIN"), getAssignmentSubmissions)

export default router