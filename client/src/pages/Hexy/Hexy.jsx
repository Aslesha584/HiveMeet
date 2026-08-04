import { useParams } from "react-router-dom";
import { useEffect, useState } from "react";
import logo from "../../assets/logo/logo.jpeg";

import { getMeeting } from "../../services/hexyService";
import { getAttendanceByMeeting } from "../../services/attendanceService";

function Hexy() {
  const { meetingCode } = useParams();

  const [meeting, setMeeting] = useState(null);
  const [attendance, setAttendance] = useState([]);

  const [answer, setAnswer] = useState(
    "Hello 👋\nI'm Hexy.\nAsk me anything about this meeting."
  );

  useEffect(() => {
    const loadData = async () => {
      const meetingData = await getMeeting(meetingCode);
      setMeeting(meetingData);

      const attendanceData = await getAttendanceByMeeting(meetingCode);
      setAttendance(attendanceData);
    };

    loadData();
  }, [meetingCode]);

  const handleQuestion = (type) => {
    if (!meeting) {
      setAnswer("Meeting not found.");
      return;
    }

    switch (type) {
      case "summary":
        setAnswer(meeting.summary || "No summary available.");
        break;

      case "key":
        setAnswer(
          meeting.keyPoints?.length
            ? "• " + meeting.keyPoints.join("\n• ")
            : "No key points available."
        );
        break;

      case "action":
        setAnswer(
          meeting.actionItems?.length
            ? "• " + meeting.actionItems.join("\n• ")
            : "No action items available."
        );
        break;

      case "decision":
        setAnswer(
          meeting.decisions?.length
            ? "• " + meeting.decisions.join("\n• ")
            : "No decisions available."
        );
        break;

      case "attendance":
        if (attendance.length === 0) {
          setAnswer("Nobody attended this meeting.");
        } else {
          setAnswer(
            attendance
              .map(
                (person) =>
                  `👤 ${person.name}\n📧 ${person.email}`
              )
              .join("\n\n")
          );
        }
        break;

      default:
        setAnswer("I couldn't understand.");
    }
  };

  if (!meeting) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white text-3xl font-bold">
        Loading Hexy...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white flex justify-center items-center p-10">

      <div className="w-full max-w-6xl bg-white rounded-3xl shadow-2xl border border-gray-200 p-12">

        {/* Logo */}

        <div className="flex flex-col items-center">

          <img
            src={logo}
            alt="HiveMeet"
            className="w-28 h-28 rounded-3xl shadow-lg object-cover"
          />

          <h1 className="text-5xl font-bold text-gray-800 mt-6">
            Hexy AI
          </h1>

          <p className="text-gray-500 text-lg mt-2">
            AI Meeting Assistant
          </p>

          <div className="mt-5 bg-gray-100 px-6 py-2 rounded-full font-semibold text-gray-700 shadow">
            Meeting • {meetingCode}
          </div>

        </div>

        {/* Buttons */}

        <div className="grid grid-cols-2 gap-6 mt-14">

          <button
            onClick={() => handleQuestion("summary")}
            className="bg-amber-500 hover:bg-amber-600 text-white rounded-2xl h-16 text-lg font-bold shadow-lg transition hover:scale-105"
          >
            📄 Summary
          </button>

          <button
            onClick={() => handleQuestion("attendance")}
            className="bg-slate-700 hover:bg-slate-800 text-white rounded-2xl h-16 text-lg font-bold shadow-lg transition hover:scale-105"
          >
            👥 Attendance
          </button>

          <button
            onClick={() => handleQuestion("key")}
            className="bg-emerald-500 hover:bg-emerald-600 text-white rounded-2xl h-16 text-lg font-bold shadow-lg transition hover:scale-105"
          >
            📌 Key Points
          </button>

          <button
            onClick={() => handleQuestion("action")}
            className="bg-indigo-500 hover:bg-indigo-600 text-white rounded-2xl h-16 text-lg font-bold shadow-lg transition hover:scale-105"
          >
            ✅ Actions
          </button>

          <button
            onClick={() => handleQuestion("decision")}
            className="bg-rose-500 hover:bg-rose-600 text-white rounded-2xl h-16 text-lg font-bold shadow-lg transition hover:scale-105 col-span-2"
          >
            🎯 Decisions
          </button>

        </div>

        {/* AI Response */}

        <div className="mt-12 bg-white border-2 border-gray-200 rounded-3xl shadow-lg p-8">

          <h2 className="text-2xl font-bold text-gray-800 mb-6">
            AI Response
          </h2>

          <div className="whitespace-pre-wrap text-lg text-gray-700 leading-9">
            {answer}
          </div>

        </div>

      </div>

    </div>
  );
}

export default Hexy;