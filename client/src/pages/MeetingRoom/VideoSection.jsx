import { useEffect, useRef, forwardRef, useImperativeHandle } from "react";

const VideoSection = forwardRef((props, ref) => {
  const videoRef = useRef(null);
  const streamRef = useRef(null);

  useEffect(() => {
    startCamera();

    return () => {
      stopCamera();
    };
  }, []);

  async function startCamera() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      });

      streamRef.current = stream;

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (err) {
      console.log(err);
    }
  }

  function stopCamera() {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
    }
  }

  function toggleCamera() {
    if (!streamRef.current) return;

    const track = streamRef.current.getVideoTracks()[0];
    track.enabled = !track.enabled;
  }

  useImperativeHandle(ref, () => ({
    toggleCamera,
    stopCamera,
  }));

  return (
    <div className="flex-1 bg-gray-900 rounded-3xl overflow-hidden">
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted
        className="w-full h-full object-cover"
      />
    </div>
  );
});

export default VideoSection;