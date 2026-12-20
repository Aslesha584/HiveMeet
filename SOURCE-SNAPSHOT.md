# HiveMeet presentation source — hosted demo

This branch includes the approved presentation source and a separate hosted launcher. The original portable Windows ZIP remains the reference for local Whisper capture. The compiled outputs and large speech model/executables are not versioned here; rebuild using server/BUILD-PORTABLE.txt and server/speech/SOURCES.txt if necessary.

Hosted demo: browser speech recognition (may process audio externally), local-rule Nectra answering performed on the server, and WebRTC with STUN (no TURN server). This is a temporary-data presentation prototype, not a production service; no database or external LLM keys. Room records are bounded and expire; restarts erase meeting history. Use test names and non-sensitive notes, share invites privately, download reports before closing. Do not claim hosted speech is local Whisper.

Build: npm ci --prefix server && npm ci --prefix client --include=dev && VITE_HOSTED_DEMO=1 npm run build --prefix client
Start: node server/hosted.js
Local source: npm ci --prefix server && npm ci --prefix client && npm run build --prefix client && node server/local.js
See FACULTY-DEMO.txt and research/RESEARCH-GUIDE.md for the original portable edition and research evaluation requirements.
