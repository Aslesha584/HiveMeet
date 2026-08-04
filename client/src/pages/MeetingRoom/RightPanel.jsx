import { Bot } from "lucide-react";

function RightPanel() {

  return (

    <div className="w-96 bg-white border-l">

      <div className="flex justify-between items-center p-5 border-b">

        <h2 className="text-2xl font-bold flex gap-2 items-center">

          <Bot />

          Hexy

        </h2>

        <button className="text-gray-500">
          ✕
        </button>

      </div>

      <div className="p-5">

        <p className="text-gray-500">

          Live transcript will appear here...

        </p>

      </div>

    </div>

  );

}

export default RightPanel;