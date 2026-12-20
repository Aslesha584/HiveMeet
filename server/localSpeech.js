import {spawn,spawnSync} from "node:child_process";
import {existsSync} from "node:fs";
import {fileURLToPath} from "node:url";
import {join} from "node:path";

const directory=fileURLToPath(new URL("./speech/",import.meta.url));
const exe=join(directory,process.platform==="win32"?"whisper-cli.exe":"whisper-cli");
const model=join(directory,"base.en.bin");
const enabled=process.env.HIVEMEET_BROWSER_ONLY!=="1"&&existsSync(model)&&existsSync(exe)&&
  spawnSync(exe,["-h"],{windowsHide:true,timeout:8000}).status===0;
function wav(pcm){
  const head=Buffer.alloc(44);
  head.write("RIFF");head.writeUInt32LE(pcm.length+36,4);head.write("WAVEfmt ",8);
  head.writeUInt32LE(16,16);head.writeUInt16LE(1,20);head.writeUInt16LE(1,22);
  head.writeUInt32LE(16000,24);head.writeUInt32LE(32000,28);head.writeUInt16LE(2,32);
  head.writeUInt16LE(16,34);head.write("data",36);head.writeUInt32LE(pcm.length,40);
  return Buffer.concat([head,pcm]);
}
function decode(pcm){
  return new Promise((resolve,reject)=>{
    const child=spawn(exe,["-m",model,"-f","-","-of","local","-ng","-np","-t","4","-l","en"],{windowsHide:true,timeout:60000,stdio:["pipe","pipe","ignore"]});
    let output="";
    child.stdout.setEncoding("utf8");
    child.stdout.on("data",chunk=>{output+=chunk;if(output.length>65536)child.kill()});
    child.once("error",reject);child.stdin.on("error",()=>{});
    child.once("close",code=>{
      if(code!==0)return reject(Error("Local speech engine failed"));
      const entries=[];
      for(const [,m,s,ms,text] of output.matchAll(/^\[00:(\d\d):(\d\d)\.(\d{3}) --> [^\]]+\]\s*([^\r\n]+)/gm)){
        const body=text.trim();
        if(body&&!/^\[.*\]$|^\(.*\)$|^\*.*\*$/i.test(body))entries.push({offset:+m*60000 + +s*1000 + +ms,text:body.slice(0,4000)});
      }
      resolve(entries);
    });
    child.stdin.end(wav(pcm));
  });
}
let tail=Promise.resolve(), queued=0;
export const localSpeech=enabled?function transcribe(bytes){
  // Do not send digital silence to the recognizer (it can hallucinate words).
  if(!bytes.length||!bytes.some(b=>b!==0))return Promise.resolve([]);
  if(queued>=16)return Promise.reject(Error("Speech queue full"));
  queued++;
  const job=tail.then(()=>decode(bytes));
  tail=job.catch(()=>{}).finally(()=>queued--);
  return job;
}:null;
