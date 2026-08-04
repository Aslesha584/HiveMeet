import { useParams, useNavigate } from "react-router-dom";
import { useState } from "react";
import { markAttendance } from "../../services/attendanceService";

function JoinMeeting() {

  const { meetingCode } = useParams();
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");

  const handleJoinMeeting = async () => {

    if (!name || !email) {
      alert("Please enter your Name and Email.");
      return;
    }

    await markAttendance(meetingCode, name, email);

    navigate("/meeting-room", {
      state: {
        meetingCode,
        name,
        email,
      },
    });

  };

  return (

    <div className="min-h-screen bg-gray-100 flex justify-center items-center">

      <div className="bg-white shadow-xl rounded-3xl p-10 w-[500px]">

        <h1 className="text-4xl font-bold text-center text-amber-600">
          🐝 HiveMeet
        </h1>

        <p className="mt-5 text-center text-gray-500">
          Join Meeting
        </p>

        <input
          type="text"
          placeholder="Your Name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="w-full mt-8 border rounded-xl p-4"
        />

        <input
          type="email"
          placeholder="Email Address"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full mt-4 border rounded-xl p-4"
        />

        <div className="mt-6 bg-gray-100 rounded-xl p-5">

          <p className="text-gray-500">
            Meeting Code
          </p>

          <h2 className="text-3xl font-bold mt-2">
            {meetingCode}
          </h2>

        </div>

        <button
          onClick={handleJoinMeeting}
          className="mt-8 w-full bg-amber-500 hover:bg-amber-600 text-white py-4 rounded-xl text-lg font-semibold"
        >
          Join Meeting
        </button>

      </div>

    </div>

  );

}

export default JoinMeeting;