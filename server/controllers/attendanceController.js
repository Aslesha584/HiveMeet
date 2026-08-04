import Attendance from "../models/Attendance.js";

// Mark Attendance
export const markAttendance = async (req, res) => {
  console.log("Attendance Request:", req.body);

  try {
    const { meetingCode, name, email } = req.body;

    // Check if this user already joined this meeting
    let attendance = await Attendance.findOne({
      meetingCode,
      email,
    });

    if (attendance) {
      return res.status(200).json({
        success: true,
        message: "Already joined",
        data: attendance,
      });
    }

    attendance = await Attendance.create({
      meetingCode,
      name,
      email,
    });

    console.log("Saved Attendance:", attendance);

    res.status(201).json({
      success: true,
      data: attendance,
    });

  } catch (error) {
    console.log(error);

    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Get Attendance by Meeting Code
export const getAttendanceByMeeting = async (req, res) => {
  try {
    const { meetingCode } = req.params;

    const attendance = await Attendance.find({
      meetingCode,
    });

    res.status(200).json({
      success: true,
      attendance,
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Get All Attendance
export const getAttendance = async (req, res) => {
  try {
    const attendance = await Attendance.find();

    res.status(200).json(attendance);

  } catch (error) {
    console.log(error);

    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};