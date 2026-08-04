import { useLocation, useNavigate } from "react-router-dom";
import logo from "../../assets/logo/logo.jpeg";

import {
  FileText,
  UserCheck,
  MessageCircle,
  Link2,
  Home,
} from "lucide-react";

function MeetingCompleted() {

  const navigate = useNavigate();
  const location = useLocation();

  const summary = location.state?.summary;
  const meetingCode = location.state?.meetingCode;
  const transcript = location.state?.transcript;

  const cards = [

    {
      title: "Meeting Minutes",
      icon: <FileText size={30} />,
      color: "bg-amber-100 text-amber-600",
      path: "/meeting-summary",
    },

    {
      title: "Attendance",
      icon: <UserCheck size={30} />,
      color: "bg-blue-100 text-blue-600",
      path: "attendance",
    },

    {
      title: "Ask Hexy",
      icon: <MessageCircle size={30} />,
      color: "bg-purple-100 text-purple-600",
      path: "hexy",
    },

    {
      title: "Copy Meeting Link",
      icon: <Link2 size={30} />,
      color: "bg-pink-100 text-pink-600",
      path: "copy",
    },

    {
      title: "Back to Dashboard",
      icon: <Home size={30} />,
      color: "bg-green-100 text-green-600",
      path: "dashboard",
    },

  ];

  const handleCardClick = (card) => {

    if (card.path === "/meeting-summary") {

      navigate("/meeting-summary", {
        state: {
          summary,
          meetingCode,
          transcript,
        },
      });

    }

    else if (card.path === "attendance") {

      navigate("/attendance", {
  state: {
    meetingCode,
  },
});

    }

    else if (card.path === "hexy") {

      navigate(`/hexy/${meetingCode}`);

    }

    else if (card.path === "copy") {

      navigator.clipboard.writeText(
        `${window.location.origin}/join/${meetingCode}`
      );

      alert("✅ Meeting Link Copied!");

    }

    else if (card.path === "dashboard") {

      navigate("/dashboard");

    }

  };

  return (

    <div className="min-h-screen bg-gray-100 flex justify-center items-center p-10">

      <div className="bg-white rounded-3xl shadow-xl w-full max-w-6xl p-12">

        {/* Logo */}
        <div className="flex justify-center">
          <img
            src={logo}
            alt="HiveMeet"
            className="w-28 h-28 object-contain"
          />
        </div>

        {/* Heading */}
        <h1 className="text-center text-4xl font-bold text-gray-800 mt-5">
          🎉 Meeting Completed
        </h1>

        <p className="text-center text-gray-500 text-lg mt-3">
          Everything is ready. Choose what you'd like to do next.
        </p>

        {/* Cards */}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mt-12">

          {cards.map((card, index) => (

            <div
              key={index}
              onClick={() => handleCardClick(card)}
              className="
                bg-white
                rounded-2xl
                border
                p-8
                cursor-pointer
                transition-all
                duration-300
                hover:-translate-y-2
                hover:shadow-2xl
                hover:border-amber-400
              "
            >

              <div
                className={`w-20 h-20 rounded-2xl flex items-center justify-center ${card.color}`}
              >
                {card.icon}
              </div>

              <h2 className="text-2xl font-bold mt-6">
                {card.title}
              </h2>

            </div>

          ))}

        </div>

      </div>

    </div>

  );

}

export default MeetingCompleted;