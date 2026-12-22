import express from "express"
import { createGroup, addGroupMember, getGroupMembers, getMyGroups, getAllGroups } from "../controllers/group.controller.js"
import { authenticateUser, authorizerole } from "../middlewares/auth.middleware.js"

const router = express.Router()

router.post("/", authenticateUser, authorizerole("STUDENT"), createGroup)
router.post("/:groupId/members", authenticateUser, authorizerole("STUDENT"), addGroupMember)
router.get("/:groupId/members", authenticateUser, authorizerole("STUDENT"), getGroupMembers)
router.get("/my", authenticateUser, authorizerole("STUDENT"), getMyGroups)
router.get("/", authenticateUser, authorizerole("ADMIN"), getAllGroups)


export default router