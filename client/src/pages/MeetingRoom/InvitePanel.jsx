import { X, Copy, Link2 } from "lucide-react";

function InvitePanel({ isOpen, onClose, meetingCode }) {
  const inviteLink = `http://localhost:5173/join/${meetingCode}`;

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(inviteLink);
      alert("Invite link copied!");
    } catch (err) {
      alert("Failed to copy link.");
    }
  };

  return (
    <div
      className={`fixed top-0 right-0 h-screen w-96 bg-white shadow-2xl z-50 transform transition-transform duration-300 ${
        isOpen ? "translate-x-0" : "translate-x-full"
      }`}
    >
      <div className="flex justify-between items-center p-6 border-b">
        <h2 className="text-2xl font-bold text-amber-600">
          Invite Participants
        </h2>

        <button onClick={onClose}>
          <X size={28} />
        </button>
      </div>

      <div className="p-6 space-y-6">

        <div>
          <p className="text-gray-500 mb-2">
            Meeting Code
          </p>

          <div className="bg-gray-100 rounded-xl p-4 text-xl font-bold text-center">
            {meetingCode}
          </div>
        </div>

        <div>
          <p className="text-gray-500 mb-2">
            Invite Link
          </p>

          <div className="bg-gray-100 rounded-xl p-4 break-all">
            {inviteLink}
          </div>
        </div>

        <button
          onClick={copyLink}
          className="w-full bg-amber-500 hover:bg-amber-600 text-white py-4 rounded-xl font-semibold flex justify-center items-center gap-2"
        >
          <Copy size={20} />
          Copy Invite Link
        </button>

        <button
          className="w-full border border-gray-300 py-4 rounded-xl font-semibold flex justify-center items-center gap-2"
        >
          <Link2 size={20} />
          Share
        </button>

      </div>
    </div>
  );
}

export default InvitePanel;