import axios from "axios";

const API = "http://localhost:5000/api/hexy";

export const getMeeting = async (meetingCode) => {
  try {

    const res = await axios.get(
      `${API}/${meetingCode}`
    );

    return res.data.meeting;

  } catch (err) {

    console.log(err);

    return null;

  }
};