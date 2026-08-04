import mongoose from "mongoose";

const meetingTranscriptSchema = new mongoose.Schema(
  {
    meetingCode: {
      type: String,
      required: true,
    },

    speaker: {
      type: String,
      required: true,
    },

    transcript: {
      type: String,
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

export default mongoose.model(
  "MeetingTranscript",
  meetingTranscriptSchema
);