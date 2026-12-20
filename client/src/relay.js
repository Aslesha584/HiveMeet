// Localhost fallback for networks without WebRTC candidates.
// Manual or triggered by stalled peer connections. No frames are saved.
export function localRelay(socket, media, screen, render) {
  const audio = new AudioContext({ sampleRate: 24000 });
  const resume=()=>{if(audio.state==="suspended")audio.resume().catch(()=>{})};
  window.addEventListener("pointerdown",resume);
  window.addEventListener("keydown",resume);
  resume();
  const incoming = new Map();
  let active = true;
  const canvas = document.createElement("canvas");
  canvas.width = 480;
  canvas.height = 270;
  const ctx = canvas.getContext("2d");
  const video = document.createElement("video");
  video.muted = true;
  video.playsInline = true;
  const timer = setInterval(() => {
    const source = screen.current || media.current;
    if (video.srcObject !== source) {
      video.srcObject = source;
      if (source) video.play().catch(() => {});
    }
    if (
      !socket.connected ||
      !source?.getVideoTracks().length ||
      video.readyState < 2
    )
      return;
    ctx.drawImage(video, 0, 0, 480, 270);
    canvas.toBlob(
      (blob) => {
        if (active && socket.connected && blob)
          socket.volatile.emit("relay", "frame", blob);
      },
      "image/jpeg",
      0.55,
    );
  }, 125);
  let processor;
  if (media.current?.getAudioTracks().length) {
    const input = audio.createMediaStreamSource(media.current);
    processor = audio.createScriptProcessor(2048, 1, 1);
    processor.onaudioprocess = (e) => {
      if (
        active &&
        socket.connected &&
        media.current?.getAudioTracks()[0]?.enabled
      )
        socket.emit(
          "relay",
          "sound",
          e.inputBuffer.getChannelData(0).slice().buffer,
        );
    };
    input.connect(processor);
    processor.connect(audio.destination);
  }
  function drop(id) {
    incoming
      .get(id)
      ?.stream.getTracks()
      .forEach((t) => t.stop());
    incoming.delete(id);
    render((old) => {
      const next = { ...old };
      delete next[id];
      return next;
    });
  }
  async function receive(id, type, bytes) {
    if (!incoming.has(id)) {
      const surface = document.createElement("canvas");
      surface.width = 480;
      surface.height = 270;
      const sink = audio.createMediaStreamDestination();
      const stream = surface.captureStream(10);
      stream.addTrack(sink.stream.getAudioTracks()[0]);
      incoming.set(id, { surface, sink, stream, next: 0 });
      render((old) => ({ ...old, [id]: stream }));
    }
    const peer = incoming.get(id);
    if (type === "frame") {
      try {
        const bitmap = await createImageBitmap(
          new Blob([bytes], { type: "image/jpeg" }),
        );
        peer.surface.getContext("2d").drawImage(bitmap, 0, 0);
        bitmap.close();
      } catch {
        /* Drop incomplete frames. */
      }
    } else {
      const data = new Float32Array(bytes);
      const buffer = audio.createBuffer(1, data.length, 24000);
      buffer.copyToChannel(data, 0);
      const src = audio.createBufferSource();
      src.buffer = buffer;
      src.connect(peer.sink);
      if (peer.next > audio.currentTime + 0.35) return;
      peer.next = Math.max(audio.currentTime + 0.035, peer.next);
      src.start(peer.next);
      peer.next += buffer.duration;
    }
  }
  const clear = () => {
    for (const id of incoming.keys()) drop(id);
  };
  socket.on("relay", receive);
  socket.on("peer-left", drop);
  socket.on("relay-stop", drop);
  socket.on("disconnect", clear);
  return () => {
    active = false;
    clearInterval(timer);
    video.srcObject = null;
    processor?.disconnect();
    window.removeEventListener("pointerdown",resume);
    window.removeEventListener("keydown",resume);
    audio.close();
    socket.off("relay", receive);
    socket.off("peer-left", drop);
    socket.off("relay-stop", drop);
    socket.off("disconnect", clear);
    if (socket.connected) socket.emit("relay-stop");
    clear();
  };
}
