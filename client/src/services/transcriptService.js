import axios from "axios";

const API = "http://localhost:5000/api/transcripts";

// Save transcript
export const saveTranscript = async (
  meetingCode,
  speaker,
  transcript
) => {

  const res = await axios.post(`${API}/save`, {
    meetingCode,
    speaker,
    transcript,
  });

  return res.data;

};

// Get all meeting transcripts
export const getMeetingTranscripts = async (
  meetingCode
) => {

  const res = await axios.get(
    `${API}/${meetingCode}`
  );

  return res.data.transcripts;

};