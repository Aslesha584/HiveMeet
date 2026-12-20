// Feed 16 kHz, mono signed PCM to the loopback meeting server. Keep short
// pre-roll, split on a pause, and include the last fragment when stopping.
export function capturePassage(track,socket,language,status,warn){
  const ctx=new AudioContext({sampleRate:16000});
  const source=ctx.createMediaStreamSource(new MediaStream([track]));
  const processor=ctx.createScriptProcessor(2048,1,1);
  let frames=[],quiet=0,voiced=0,closed=false,waiting=0;
  const show=message=>{if(!closed)status(message)};
  function flush(){
    // Keep a short tail so the decoder sees word endings, without a full
    // second of room noise after every sentence.
    const chunk=frames.slice(0,frames.length-Math.max(0,quiet-2)),keep=voiced>=2;
    frames=[];quiet=0;voiced=0;
    if(!keep)return;
    if(!socket.connected){warn("Speech interrupted. Check the latest notes.");return}
    const buffer=new Int16Array(chunk.length*2048);
    chunk.forEach((x,i)=>buffer.set(x,i*2048));
    let peak=0;
    for(const value of buffer)peak=Math.max(peak,Math.abs(value));
    const scale=Math.min(6,26000/Math.max(1,peak));
    for(let n=0;n<buffer.length;n++)buffer[n]=Math.round(buffer[n]*scale);
    waiting++;show("Writing notes…");
    socket.timeout(120000).emit("passage",buffer.buffer,language,(err,result)=>{
      waiting--;
      if(err||result?.error){warn("A passage could not be saved. Review the notes and add missing details.");return}
      show(waiting?"Writing notes…":result?.count?"Listening · saved":"No clear words detected. Check your microphone.");
    });
  }
  processor.onaudioprocess=e=>{
    if(closed||!track.enabled)return;
    const x=e.inputBuffer.getChannelData(0),frame=new Int16Array(x.length);
    let energy=0;
    for(let i=0;i<x.length;i++){energy+=x[i]*x[i];frame[i]=Math.round(32767*Math.max(-1,Math.min(1,x[i])))}
    frames.push(frame);
    if(Math.sqrt(energy/x.length)>.004){voiced++;quiet=0;if(voiced===2)show("Hearing speech…")}
    else quiet++;
    if(!voiced&&frames.length>2)frames.shift();
    if(quiet>=8||frames.length>=164||(frames.length>=95&&quiet>=3))flush();
  };
  const wake=()=>ctx.resume().catch(()=>show("Click inside the meeting to enable audio"));
  ctx.onstatechange=()=>{if(!closed)show(ctx.state==="running"?"Listening":"Click inside the meeting to enable audio")};
  window.addEventListener("pointerdown",wake);
  source.connect(processor);processor.connect(ctx.destination);
  if(ctx.state!=="running"){show("Click inside the meeting to enable audio");wake()}else show("Listening");
  return {stop(){
    if(closed)return;
    closed=true;flush();window.removeEventListener("pointerdown",wake);
    processor.onaudioprocess=null;source.disconnect();processor.disconnect();ctx.close().catch(()=>{});
  }};
}
