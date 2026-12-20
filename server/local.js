import {localSpeech} from "./localSpeech.js";
// Local classroom edition. No .env loading or remote provider in this launcher.
import express from "express";
import http from "node:http";
import { Server } from "socket.io";
import { setupLive } from "./live.js";
import { fileURLToPath } from "node:url";
import { execFile } from "node:child_process";
delete process.env.OPENROUTER_API_KEY;
const app = express(), server = http.createServer(app);
const allowed = req => req.headers.host === '127.0.0.1:' + server.address().port &&
  (!req.headers.origin || req.headers.origin === 'http://' + req.headers.host);
const io = new Server(server,{allowRequest:(req,cb)=>cb(null,allowed(req))});
app.use((req,res,next)=> allowed(req) ? next() : res.sendStatus(403));
app.use(express.json({limit:"1mb"}));
setupLive(app,io,{localOnly:true,localSpeech});
console.log(localSpeech?"English speech: local Whisper":"Local Whisper unavailable. Browser speech fallback.");
app.use(express.static(fileURLToPath(new URL("../client/dist/",import.meta.url))));
const port = Number(process.argv[2] || 5173);
server.once("error",e=>{
  if(e.code==="EADDRINUSE") server.listen(0,"127.0.0.1");
  else throw e;
});
server.listen(port,"127.0.0.1");
server.on("listening",()=>{
  const url="http://127.0.0.1:"+server.address().port+"/";
  console.log("HiveMeet classroom demo • "+url+"\nKeep this window open. Press Ctrl+C to stop.");
  if(process.platform==="win32") execFile("rundll32.exe",["url.dll,FileProtocolHandler",url],err=>{if(err)console.log("Open "+url+" in Chrome or Edge.")});
});
