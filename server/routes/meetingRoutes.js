import express from "express";
import {
  createMeeting,
  getMeetingByCode,
  saveMeetingAI,
} from "../controllers/meetingController.js";

const router = express.Router();

// Create a new meeting
router.post("/", createMeeting);
router.put("/save-ai", saveMeetingAI);

// Get meeting by meeting code
router.get("/:meetingCode", getMeetingByCode);

export default router;