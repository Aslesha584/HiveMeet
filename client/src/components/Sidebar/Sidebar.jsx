import logo from "../../assets/logo/logo.jpeg";
import {
  Home,
  Calendar,
  Bot,
  FileText,
  User,
  PlusCircle,
} from "lucide-react";

function Sidebar() {
  return (
    <aside className="w-72 bg-white shadow-lg flex flex-col p-8">

      <div className="flex items-center gap-3 mb-10">
  <img
    src={logo}
    alt="HiveMeet"
    className="w-12 h-12"
  />

  <h1 className="text-3xl font-bold text-amber-700">
    HiveMeet
  </h1>
</div>

      <nav className="flex flex-col gap-4">

        <button className="flex items-center gap-3 bg-amber-500 text-white px-4 py-3 rounded-xl font-semibold">
          <PlusCircle size={22}/>
          Start Meeting
        </button>

        <button className="flex items-center gap-3 hover:bg-gray-100 p-3 rounded-xl">
          <Home size={20}/>
          Home
        </button>

        <button className="flex items-center gap-3 hover:bg-gray-100 p-3 rounded-xl">
          <Calendar size={20}/>
          Meetings
        </button>

        <button className="flex items-center gap-3 hover:bg-gray-100 p-3 rounded-xl">
          <Bot size={20}/>
          Hive AI
        </button>

        <button className="flex items-center gap-3 hover:bg-gray-100 p-3 rounded-xl">
          <FileText size={20}/>
          AI Notes
        </button>

        <button className="flex items-center gap-3 hover:bg-gray-100 p-3 rounded-xl">
          <User size={20}/>
          Profile
        </button>

      </nav>

    </aside>
  );
}

export default Sidebar;