import Sidebar from "../../components/Sidebar/Sidebar";
import Topbar from "../../components/Topbar/Topbar";
import DashboardCard from "../../components/DashboardCard/DashboardCard";
import { useNavigate } from "react-router-dom";
import axios from "axios";

function Dashboard() {
  const navigate = useNavigate();

  const handleStartMeeting = async () => {
  try {

    const response = await axios.post(
      "http://localhost:5000/api/meetings",
      {
        title: "Instant Meeting",
        description: "",
        host: "Aslesha",
        scheduledAt: new Date(),
      }
    );

    const meetingCode = response.data.meeting.meetingCode;

    navigate("/meeting-room", {
      state: {
        meetingCode,
        name: "Aslesha",
        email: "sit24co004@sairamtap.edu.in",
        isHost: true,
      },
    });

  } catch (error) {
    console.error("Start Meeting Error:", error);
    alert("Unable to start meeting.");
  }
};

  return (
    <div className="flex min-h-screen bg-gray-100">
      <Sidebar />

      <main className="flex-1 p-8">
        <Topbar />

        <div className="bg-gradient-to-r from-amber-400 to-orange-500 rounded-3xl p-10 text-white shadow-xl">
          <h1 className="text-5xl font-bold">
            Start Your Next Meeting
          </h1>

          <p className="mt-4 text-xl">
            Record meetings, generate AI summaries and collaborate smarter.
          </p>

          <button
            onClick={handleStartMeeting}
            className="mt-8 bg-white text-amber-600 px-8 py-4 rounded-xl font-bold hover:scale-105 transition"
          >
            🚀 Start Instant Meeting
          </button>
        </div>

        <div className="grid grid-cols-2 gap-6 mt-8">
          <DashboardCard
            title="📅 Today's Meetings"
            description="No meetings scheduled today."
            button="View"
          />

          <DashboardCard
            title="🤖 Hive AI"
            description="Chat with your meetings and ask anything."
            button="Open AI"
          />

          <DashboardCard
            title="📝 AI Summaries"
            description="Meeting summaries will appear here."
            button="View"
          />

          <DashboardCard
            title="📜 Recent Meetings"
            description="View your latest meeting recordings."
            button="Open"
          />
        </div>
      </main>
    </div>
  );
}

export default Dashboard;