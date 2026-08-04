import { Bell, Search } from "lucide-react";

function Topbar() {
  return (
    <div className="flex justify-between items-center mb-8">

      <div>
        <h1 className="text-3xl font-bold">
          Good Evening 👋
        </h1>

        <p className="text-gray-500">
          Ready for your next AI meeting?
        </p>
      </div>

      <div className="flex items-center gap-5">

        <Search className="cursor-pointer"/>

        <Bell className="cursor-pointer"/>

        <img
          src="https://ui-avatars.com/api/?name=A"
          className="w-11 rounded-full"
        />

      </div>

    </div>
  );
}

export default Topbar;