import express from "express";
import { getHexyMeeting } from "../controllers/hexyController.js";

const router = express.Router();

router.get("/:meetingCode", getHexyMeeting);

export default router;