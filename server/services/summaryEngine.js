export const generateMeetingSummary = (transcript) => {
  const sentences = transcript
    .split(/[.!?]/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);

  // Summary
  const summary =
    sentences.length > 0
      ? sentences.slice(0, 3).join(". ") + "."
      : "No meeting content found.";

  // Keywords
  const keywords = [
    "environment",
    "pollution",
    "plastic",
    "meeting",
    "project",
    "discussion",
    "deadline",
    "report",
    "presentation",
    "assignment",
    "ai",
    "attendance",
    "interview",
    "database",
    "frontend",
    "backend",
  ];

  const keyPoints = [];

  keywords.forEach((word) => {
    if (transcript.toLowerCase().includes(word)) {
      keyPoints.push(word);
    }
  });

  // Action Items
  const actionItems = [];

  sentences.forEach((sentence) => {
    const s = sentence.toLowerCase();

    if (
      s.includes("will") ||
      s.includes("should") ||
      s.includes("must") ||
      s.includes("need to") ||
      s.includes("submit") ||
      s.includes("complete")
    ) {
      actionItems.push(sentence);
    }
  });

  // Decisions
  const decisions = [];

  sentences.forEach((sentence) => {
    const s = sentence.toLowerCase();

    if (
      s.includes("decided") ||
      s.includes("agreed") ||
      s.includes("final") ||
      s.includes("approved") ||
      s.includes("tomorrow")
    ) {
      decisions.push(sentence);
    }
  });

  return {
    summary,
    keyPoints,
    actionItems,
    decisions,
  };
};