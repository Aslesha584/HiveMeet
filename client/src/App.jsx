import { BrowserRouter, Routes, Route } from "react-router-dom";
import Attendance from "./pages/Attendance/Attendance";
import ProfileSetup from "./pages/ProfileSetup";
import Landing from "./pages/Landing/Landing";
import Dashboard from "./pages/Dashboard/Dashboard";
import MeetingRoom from "./pages/MeetingRoom/MeetingRoom";
import JoinMeeting from "./pages/JoinMeeting/JoinMeeting";
import MeetingCompleted from "./pages/MeetingCompleted/MeetingCompleted";
import MeetingSummary from "./pages/MeetingSummary/MeetingSummary";
import Hexy from "./pages/Hexy/Hexy";

function App() {
  return (
    <BrowserRouter>
      <Routes>

        {/* First Screen */}
        <Route path="/" element={<ProfileSetup />} />
        <Route
    path="/attendance"
    element={<Attendance />}
/>

        {/* Landing */}
        <Route path="/landing" element={<Landing />} />

       <Route
  path="/hexy/:meetingCode"
  element={<Hexy />}
/>

        {/* Dashboard */}
        <Route path="/dashboard" element={<Dashboard />} />

        {/* Meeting Room */}
        <Route path="/meeting-room" element={<MeetingRoom />} />

        {/* Join Meeting */}
        <Route path="/join/:meetingCode" element={<JoinMeeting />} />

        {/* Meeting Summary */}
        <Route path="/meeting-summary" element={<MeetingSummary />} />
        <Route path="/profile" element={<ProfileSetup />} />

        {/* Meeting Completed */}
        <Route
          path="/meeting-completed"
          element={<MeetingCompleted />}
        />

      </Routes>
    </BrowserRouter>
  );
}

export default App;