import Meeting from "../models/Meeting.js";

export const getHexyMeeting = async (req, res) => {

  try {

    const { meetingCode } = req.params;

    const meeting = await Meeting.findOne({
      meetingCode,
    });

    if (!meeting) {

      return res.status(404).json({
        success: false,
        message: "Meeting not found",
      });

    }

    res.status(200).json({
      success: true,
      meeting,
    });

  }

  catch (error) {

    res.status(500).json({
      success: false,
      message: error.message,
    });

  }

};