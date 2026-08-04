import axios from "axios";
const API = "http://localhost:5000/api/meetings";

export const saveMeetingAI = async (meetingData) => {
  try {

    const res = await axios.put(
      `${API}/save-ai`,
      meetingData
    );

    return res.data;

  } catch (err) {

    console.log(err);

  }
};