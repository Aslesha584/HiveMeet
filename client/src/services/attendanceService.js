import axios from "axios";

const API = "http://localhost:5000/api/attendance";

// Mark attendance when user joins
export const markAttendance = async (meetingCode, name, email) => {
  try {

    const res = await axios.post(`${API}/mark`, {
      meetingCode,
      name,
      email,
    });

    return res.data;

  } catch (err) {

    console.log(err);

  }
};

// Get attendance of one meeting
export const getAttendanceByMeeting = async (meetingCode) => {

  try {

    const res = await axios.get(
      `${API}/meeting/${meetingCode}`
    );

    return res.data.attendance;

  } catch (err) {

    console.log(err);

    return [];

  }

};