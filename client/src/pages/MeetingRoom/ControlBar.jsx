import {
  Mic,
  Video,
  Monitor,
  Users,
  PhoneOff,
} from "lucide-react";

function ControlBar({
  cameraOn,
  toggleCamera,
  endMeeting,
}) {
  return (
    <div className="flex justify-center gap-5 py-6">

      {/* Microphone */}
      <button className="bg-gray-800 p-4 rounded-full hover:bg-gray-700 transition">
        <Mic className="text-white" />
      </button>

      {/* Camera */}
      <button
        onClick={toggleCamera}
        className={`p-4 rounded-full transition ${
          cameraOn
            ? "bg-gray-800 hover:bg-gray-700"
            : "bg-red-600 hover:bg-red-700"
        }`}
      >
        <Video className="text-white" />
      </button>

      {/* Screen Share */}
      <button className="bg-gray-800 p-4 rounded-full hover:bg-gray-700 transition">
        <Monitor className="text-white" />
      </button>

      {/* Participants */}
      <button className="bg-gray-800 p-4 rounded-full hover:bg-gray-700 transition">
        <Users className="text-white" />
      </button>

      {/* End Meeting */}
      <button
        onClick={endMeeting}
        className="bg-red-600 p-4 rounded-full hover:bg-red-700 transition"
      >
        <PhoneOff className="text-white" />
      </button>

    </div>
  );
}

export default ControlBar;