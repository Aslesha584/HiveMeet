import Meeting from "../models/Meeting.js";

const generateMeetingCode = () => {

  const firstWords = [
    "happy",
    "magic",
    "golden",
    "apple",
    "honey",
    "smart",
    "rocket",
    "oops",
  ];

  const secondWords = [
    "bee",
    "river",
    "ball",
    "cloud",
    "forest",
    "class",
    "garden",
    "team",
  ];

  const first =
    firstWords[Math.floor(Math.random() * firstWords.length)];

  const second =
    secondWords[Math.floor(Math.random() * secondWords.length)];

  const random =
    Math.floor(1000 + Math.random() * 9000);

  return `${first}-${second}-${random}`;
};
export const createMeeting = async (req, res) => {

  try {

    const {
      title,
      description,
      host,
      scheduledAt,
    } = req.body;

    const meetingCode = generateMeetingCode();

    const meeting = await Meeting.create({
      title,
      description,
      host,
      meetingCode,
      scheduledAt,
    });

    res.status(201).json({
      success: true,
      meeting,
    });

  } catch (error) {

    res.status(500).json({
      success: false,
      message: error.message,
    });

  }
};
export const getMeetingByCode = async (req, res) => {
  try {
    const { meetingCode } = req.params;

    const meeting = await Meeting.findOne({ meetingCode });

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

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};
export const saveMeetingAI = async (req, res) => {
  try {

    const {
      meetingCode,
      transcript,
      summary,
      keyPoints,
      actionItems,
      decisions,
    } = req.body;

    const meeting = await Meeting.findOneAndUpdate(
      { meetingCode },
      {
        transcript,
        summary,
        keyPoints,
        actionItems,
        decisions,
        hexyLink: `/hexy/${meetingCode}`,
      },
      {
        new: true,
      }
    );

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

  } catch (error) {

    res.status(500).json({
      success: false,
      message: error.message,
    });

  }
};