import { jsPDF } from "jspdf";

export const downloadMeetingPDF = (data) => {

  const doc = new jsPDF();

  let y = 20;

  doc.setFontSize(20);
  doc.text("HiveMeet - Minutes of Meeting", 20, y);

  y += 20;

  doc.setFontSize(14);

  doc.text("Summary", 20, y);

  y += 10;

  doc.setFontSize(11);

  doc.text(doc.splitTextToSize(data.summary || "", 170), 20, y);

  y += 40;

  doc.setFontSize(14);
  doc.text("Key Points", 20, y);

  y += 10;

  data.keyPoints.forEach((item) => {
    doc.text("• " + item, 25, y);
    y += 8;
  });

  y += 10;

  doc.setFontSize(14);
  doc.text("Action Items", 20, y);

  y += 10;

  data.actionItems.forEach((item) => {
    doc.text("• " + item, 25, y);
    y += 8;
  });

  y += 10;

  doc.setFontSize(14);
  doc.text("Decisions", 20, y);

  y += 10;

  data.decisions.forEach((item) => {
    doc.text("• " + item, 25, y);
    y += 8;
  });

  doc.save("HiveMeet_Minutes.pdf");

};