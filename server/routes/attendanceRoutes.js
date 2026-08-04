import express from "express";

import {
  markAttendance,
  getAttendance,
  getAttendanceByMeeting,
} from "../controllers/attendanceController.js";

const router = express.Router();

// Mark Attendance
router.post("/mark", markAttendance);

// Get All Attendance
router.get("/", getAttendance);

// Get Attendance by Meeting Code
router.get("/meeting/:meetingCode", getAttendanceByMeeting);

export default router;