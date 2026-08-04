import { useEffect, useRef, useState } from "react";

function useSpeechRecognition() {

  const [transcript, setTranscript] = useState("");

  const recognitionRef = useRef(null);

  useEffect(() => {

    const SpeechRecognition =
      window.SpeechRecognition ||
      window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      console.log("Speech Recognition not supported");
      return;
    }

    const recognition = new SpeechRecognition();

    recognition.continuous = true;
    recognition.interimResults = false;
    recognition.lang = "en-US";

    recognition.onresult = (event) => {

      let finalText = "";

      for (
        let i = event.resultIndex;
        i < event.results.length;
        i++
      ) {

        if (event.results[i].isFinal) {
          finalText += event.results[i][0].transcript + " ";
        }

      }

      setTranscript((prev) => prev + finalText);

    };

    recognition.onerror = (event) => {
      console.log("Speech Error:", event.error);
    };

    recognition.onend = () => {
      console.log("Recognition Restarted...");
      recognition.start();
    };

    recognition.start();

    recognitionRef.current = recognition;

    return () => {

      recognition.onend = null;

      recognition.stop();

    };

  }, []);

  const stopListening = () => {

    if (recognitionRef.current) {

      recognitionRef.current.onend = null;

      recognitionRef.current.stop();

    }

  };

  return {
    transcript,
    stopListening,
  };

}

export default useSpeechRecognition;