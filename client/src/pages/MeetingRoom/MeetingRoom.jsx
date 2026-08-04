import { useState, useEffect, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { saveMeetingAI } from "../../services/meetingService";

import VideoSection from "./VideoSection";
import ControlBar from "./ControlBar";
import RightPanel from "./RightPanel";
import InvitePanel from "./InvitePanel";

import useSpeechRecognition from "../../hooks/useSpeechRecognition";
import { generateSummary } from "../../services/aiService";
import { markAttendance } from "../../services/attendanceService";


function MeetingRoom() {
  const location = useLocation();
  const navigate = useNavigate();

  const meetingCode =
    location.state?.meetingCode || "Unknown Meeting";

  const name =
    location.state?.name || "Aslesha";

  const email =
    location.state?.email || "sit24co004@sairamtap.edu.in";
  

  const { transcript, stopListening } = useSpeechRecognition();

  const videoRef = useRef(null);

  // ✅ Prevent duplicate attendance
  const attendanceSaved = useRef(false);

  const [cameraOn, setCameraOn] = useState(true);
  const [showAI, setShowAI] = useState(false);
  const [showInvite, setShowInvite] = useState(false);
  const [loading, setLoading] = useState(false);

  const [seconds, setSeconds] = useState(0);

  // Timer
  useEffect(() => {
    const timer = setInterval(() => {
      setSeconds((prev) => prev + 1);
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  // ✅ Save attendance only once
  useEffect(() => {
    if (attendanceSaved.current) return;

    attendanceSaved.current = true;

    const saveHostAttendance = async () => {
      try {
        await markAttendance(meetingCode, name, email);
        console.log("Attendance Saved!");
      } catch (err) {
        console.log(err);
      }
    };

    saveHostAttendance();
  }, [meetingCode, name, email]);

  const formatTime = () => {
    const hrs = String(Math.floor(seconds / 3600)).padStart(2, "0");
    const mins = String(Math.floor((seconds % 3600) / 60)).padStart(2, "0");
    const secs = String(seconds % 60).padStart(2, "0");

    return `${hrs}:${mins}:${secs}`;
  };

  const handleEndMeeting = async () => {
    try {
      setLoading(true);

      console.log("Transcript:", transcript);

      if (!transcript.trim()) {
        alert(
          "No speech detected. Please speak for a few seconds before ending the meeting."
        );
        setLoading(false);
        return;
      }

      stopListening();

      const summary = await generateSummary(transcript);

      await saveMeetingAI({
        meetingCode,
        transcript,
        summary: summary.summary,
        keyPoints: summary.keyPoints,
        actionItems: summary.actionItems,
        decisions: summary.decisions,
      });

      console.log("Meeting AI Saved Successfully");

      navigate("/meeting-completed", {
        state: {
          summary,
          meetingCode,
          transcript,
        },
      });

    } catch (err) {
      console.error(err);
      alert("Failed to generate AI summary.");
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen text-3xl font-bold">
        🤖 Generating AI Minutes...
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-gray-100">

      {/* Timer */}
      <div className="absolute top-5 left-1/2 -translate-x-1/2 bg-black/70 text-white px-5 py-2 rounded-full z-50">
        ⏱ {formatTime()}
      </div>

      {/* Invite Button */}
      <button
        onClick={() => setShowInvite(true)}
        className="absolute top-5 right-6 z-50 bg-amber-500 hover:bg-amber-600 text-white px-5 py-3 rounded-xl"
      >
        👥 Invite
      </button>

      {/* Left Side */}
      <div className="flex-1 flex flex-col p-5 gap-5">

        <VideoSection ref={videoRef} />

        <ControlBar
          cameraOn={cameraOn}
          toggleCamera={() => {
            videoRef.current.toggleCamera();
            setCameraOn(!cameraOn);
          }}
          endMeeting={handleEndMeeting}
        />

      </div>

      {/* Hexy Side Panel */}
      {showAI && <RightPanel />}

      {/* Invite Panel */}
      <InvitePanel
        isOpen={showInvite}
        onClose={() => setShowInvite(false)}
        meetingCode={meetingCode}
      />

      {/* Hexy Button */}
      <button
        onClick={() => setShowAI(!showAI)}
        className="fixed right-8 bottom-8 bg-amber-500 hover:bg-amber-600 text-white px-6 py-3 rounded-full shadow-xl"
      >
        🤖 Hexy
      </button>

    </div>
  );
}

export default MeetingRoom;