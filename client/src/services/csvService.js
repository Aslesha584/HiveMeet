import { saveAs } from "file-saver";

export const downloadAttendanceCSV = (attendance) => {

  let csv = "Name,Email,Meeting Code\n";

  attendance.forEach((person) => {
    csv += `${person.name},${person.email},${person.meetingCode}\n`;
  });

  const blob = new Blob([csv], {
    type: "text/csv;charset=utf-8;",
  });

  saveAs(blob, "Attendance.csv");

};