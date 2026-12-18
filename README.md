## Classroom release

For this GitHub checkout, use Node 24. Run npm ci in server, then npm ci and npm run build in client. From the repository root run node server/local.js. Open the printed loopback URL. The standalone review and supporting materials are distributed separately. Use the synthetic classroom only.

For faculty review use START-HERE.txt and Open-HiveMeet.cmd. The following setup is for developers only.

# HiveMeet | Local demo

Install Node 24. Open two PowerShell terminals in the extracted HiveMeet-main folder.

**Terminal 1**
```powershell
cd server
npm ci
npm run dev
```

**Terminal 2**
```powershell
cd client
npm ci
npm run dev
```

Open http://127.0.0.1:5173 in Chrome or Edge. Use the port printed by Vite if different. Keep the same address to retain your browser profile. No keys needed for the basic demo.

## Try a meeting

1. Set up a profile. Start a Team, Classroom or Interview meeting. Copy the invite and open it in a private window on the same computer. Enter a different guest profile. Use headphones or mute one window.
2. Get everyone's permission before recording captions or sending content to external providers. Select a speaking language per device and enable transcription. For a repeatable test use Transcript → Add spoken notes manually. Try “We agreed to launch on Friday. I will prepare the slides.”
3. Ask Nectra about Friday. Review the excerpts, request a summary, suggest a poll and publish it after editing. Vote as a guest. Extract action items and confirm each useful task. Interview mode adds question and response review. Catch up uses notes recorded before the participant first joined.
4. Try repeated questions and answer as host. HiveAlert supports arrivals, departures or both. A six-second delay suppresses short reconnects. Try HiveTranslate with sample phrases or OpenRouter and test the target voice first. Original audio continues until translated playback begins. Speech recognition and voices depend on device and browser.
5. Choose End for all. Download minutes, attendance PDF and CSV under Attendance before leaving. Reopen the transcript and results under Meeting history. Smart Links are readable by anyone with the link, including participant names in notes. Chat and the attendance roster are excluded. Print the archive with the search box empty for a full transcript.
6. For another meeting in this tab, hosts can load history in Nectra and search prior meetings. Cross-meeting search uses up to 100 recent entries per loaded meeting. Sign-out forgets browser access to history. Save links first.

## Optional services

Copy server/.env.example to server/.env and supply your own MongoDB URI for persistent completed archives. Restart the backend. Without MongoDB the history disappears on restart. Live rooms are in memory. Add an OpenRouter key and available model for generated summaries, translation and AI assistance. AI can receive transcript content. Local results are keyword-based excerpts and suggestions. Always check original evidence. Archive Nectra is literal search. The local heuristics for decisions and actions use English keywords.

## Limits and verification

Demo profiles use browser secrets without verified accounts. Use sample content. Do not expose this server publicly. Production deployment needs authentication, access and retention controls, HTTPS, restricted origins, rate limits, TURN and load testing. Eight signaling clients have been tested, not eight simultaneous video feeds. Passing a localhost invite to another device will not work. Tamil font included for reports. Other scripts depend on available system fonts. Non-Latin PDF lines are rendered as images.

Run node --test notes.test.js inside server. For the optional browser test, start both apps on the default ports with no external services, install Python Playwright and its Chromium browser, and run python tests/browser.py from this folder. The test uses simulated media and creates sample meeting records. Use npm run build in client for the production frontend build. Older documents in docs/previous are historical.

## Classroom demo update

- If remote media stalls on localhost, enable **Local relay** in both windows. This opt-in fallback sends 480×270 JPEG frames and mono audio through the local Socket.IO server while enabled. Use trusted local windows only. Keep headphones on to prevent feedback. Normal WebRTC remains the default.
- In the listening window select Tamil and enable Automatic translation. In the other window expand **Try offline translation** and send the Thursday report sentence. Samples are real transcript entries. The offline glossary covers selected English, Tamil and Japanese phrases in server/phrases.js. Arbitrary sentences require OpenRouter. A matching installed device voice is required for spoken output.
- Try “When is the deadline?” and “கடைசி தேதி எப்போது?” in Questions. Matching uses a curated glossary and word overlap. It cannot infer every paraphrase.
- Hosts can use Polls → Check understanding. Participants can request another example voluntarily. Counts are based only on respondents. Polls are not anonymous.
- Add a task, end the meeting, and start a second one in the same browser. Under Nectra choose Load meeting history and Carry forward. This copies an unfinished task into the current meeting once. The original stays unchanged.
- Run node tests/rooms.mjs from the project root after installing both packages. This starts a temporary isolated server and simulates the external provider. The browser test uses fake camera and mic feeds and intercepts announcement text. Set CHROME_BIN if using your own Chromium executable.

## UI and accessibility update

On Windows, extract the complete folder and double-click Start-HiveMeet.cmd with Node 24 installed, or use the two terminals above. Close both terminal windows when finished. Use a normal and a private window for two separate people.

Use the Classroom, Interview or Team shortcut. Guests can raise a hand and the host can lower it after answering. The timer shows elapsed room time. Switching sidebar tabs preserves typed drafts until leaving the room. Transcript → Bookmark saves selected lines privately in this window. Download bookmarks before leaving. See HiveMeet-Quick-Guide.pdf for a walkthrough.
