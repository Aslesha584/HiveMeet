import { useEffect, useState } from "react";

function LiveTranscript({ onTranscriptChange }) {
  const [transcript, setTranscript] = useState("");

  useEffect(() => {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      alert("Speech Recognition is not supported in this browser.");
      return;
    }

    const recognition = new SpeechRecognition();

    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = "en-US";

    recognition.onresult = (event) => {
      let text = "";

      for (let i = 0; i < event.results.length; i++) {
        text += event.results[i][0].transcript + " ";
      }

      setTranscript(text);

      if (onTranscriptChange) {
        onTranscriptChange(text);
      }
    };

    recognition.start();

    return () => {
      recognition.stop();
    };
  }, []);

  return (
    <div className="bg-gray-900 rounded-xl p-5 text-white h-64 overflow-y-auto">

      <h2 className="text-xl font-bold mb-4">
        🎙 Live Transcript
      </h2>

      <p className="text-gray-300 whitespace-pre-wrap">
        {transcript || "Start speaking..."}
      </p>

    </div>
  );
}

export default LiveTranscript;