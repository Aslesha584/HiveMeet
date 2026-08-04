import MeetingTranscript from "../models/MeetingTranscript.js";

// Save transcript of one participant
export const saveTranscript = async (req, res) => {
  try {
    const { meetingCode, speaker, transcript } = req.body;

    const saved = await MeetingTranscript.create({
      meetingCode,
      speaker,
      transcript,
    });

    res.status(201).json({
      success: true,
      data: saved,
    });

  } catch (error) {
    console.log(error);

    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Get all transcripts of one meeting
export const getMeetingTranscripts = async (req, res) => {
  try {

    const { meetingCode } = req.params;

    const transcripts = await MeetingTranscript.find({
      meetingCode,
    });

    res.status(200).json({
      success: true,
      transcripts,
    });

  } catch (error) {

    res.status(500).json({
      success: false,
      message: error.message,
    });

  }
};
