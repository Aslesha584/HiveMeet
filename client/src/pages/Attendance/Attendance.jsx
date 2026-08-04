import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { getAttendanceByMeeting } from "../../services/attendanceService";
import { downloadAttendanceCSV } from "../../services/csvService";

function Attendance() {

  const location = useLocation();

  const meetingCode = location.state?.meetingCode;

  const [attendance, setAttendance] = useState([]);

  useEffect(() => {

    const fetchAttendance = async () => {

      if (!meetingCode) return;

      const data = await getAttendanceByMeeting(meetingCode);

      setAttendance(data);

    };

    fetchAttendance();

  }, [meetingCode]);

  return (

    <div className="min-h-screen bg-gray-100 p-10">

      <div className="max-w-5xl mx-auto bg-white rounded-3xl shadow-xl p-10">

        <div className="flex justify-between items-center">

          <h1 className="text-4xl font-bold text-amber-600">
            👥 Attendance
          </h1>

          <button
            onClick={() => downloadAttendanceCSV(attendance)}
            className="bg-amber-500 hover:bg-amber-600 text-white px-6 py-3 rounded-xl font-semibold"
          >
            📥 Download CSV
          </button>

        </div>

        <table className="w-full mt-10 border rounded-xl overflow-hidden">

          <thead className="bg-amber-500 text-white">

            <tr>
              <th className="p-4">Name</th>
              <th className="p-4">Email</th>
              <th className="p-4">Meeting Code</th>
            </tr>

          </thead>

          <tbody>

            {attendance.length === 0 ? (

              <tr>
                <td
                  colSpan="3"
                  className="text-center p-8 text-gray-500"
                >
                  No attendance found.
                </td>
              </tr>

            ) : (

              attendance.map((person) => (

                <tr
                  key={person._id}
                  className="text-center border hover:bg-gray-50"
                >

                  <td className="p-4">{person.name}</td>

                  <td className="p-4">{person.email}</td>

                  <td className="p-4">{person.meetingCode}</td>

                </tr>

              ))

            )}

          </tbody>

        </table>

      </div>

    </div>

  );

}

export default Attendance;