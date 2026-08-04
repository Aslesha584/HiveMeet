import { useLocation } from "react-router-dom";
import { downloadMeetingPDF } from "../../services/pdfService";
function MeetingSummary() {
  const { state } = useLocation();

  const data = state?.summary;

  if (!data) {
    return (
      <div className="min-h-screen flex items-center justify-center text-2xl">
        No Meeting Summary Found
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100 py-10 px-6">

      <div className="max-w-5xl mx-auto bg-white rounded-3xl shadow-xl p-10">

        <h1 className="text-4xl font-bold mb-10">
          📝 Minutes of Meeting
        </h1>

        {/* Summary */}
        <div className="mb-10">
          <h2 className="text-2xl font-semibold text-amber-600 mb-3">
            Summary
          </h2>

          <p className="text-gray-700 leading-8">
            {data.summary}
          </p>
        </div>

        {/* Key Points */}
        <div className="mb-10">
          <h2 className="text-2xl font-semibold text-amber-600 mb-3">
            📌 Key Points
          </h2>

          <ul className="list-disc ml-6 space-y-2">
            {data.keyPoints?.map((item, index) => (
              <li key={index}>{item}</li>
            ))}
          </ul>
        </div>

        {/* Action Items */}
        <div className="mb-10">
          <h2 className="text-2xl font-semibold text-amber-600 mb-3">
            ✅ Action Items
          </h2>

          <ul className="list-disc ml-6 space-y-2">
            {data.actionItems?.map((item, index) => (
              <li key={index}>{item}</li>
            ))}
          </ul>
        </div>

        {/* Decisions */}
        <div className="mb-10">
          <h2 className="text-2xl font-semibold text-amber-600 mb-3">
            🎯 Decisions
          </h2>

          <ul className="list-disc ml-6 space-y-2">
            {data.decisions?.map((item, index) => (
              <li key={index}>{item}</li>
            ))}
          </ul>
        </div>

        <button
  onClick={() => downloadMeetingPDF(data)}
  className="bg-amber-500 hover:bg-amber-600 text-white px-8 py-4 rounded-xl font-semibold"
>
          📄 Download PDF
        </button>

      </div>

    </div>
  );
}

export default MeetingSummary;