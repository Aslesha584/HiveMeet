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
4. Try repeated questions and answer as host. HiveAlert supports arrivals, departures or both. A six-second delay suppresses short reconnects. With OpenRouter enabled, try HiveTranslate and test the target voice first. Original audio continues until translated playback begins. Speech recognition and voices depend on device and browser.
5. Choose End for all. Download minutes, attendance PDF and CSV under Attendance before leaving. Reopen the transcript and results under Meeting history. Smart Links are readable by anyone with the link, including participant names in notes. Chat and the attendance roster are excluded. Print the archive with the search box empty for a full transcript.
6. For another meeting in this tab, hosts can load history in Nectra and search prior meetings. Cross-meeting search uses up to 100 recent entries per loaded meeting. Sign-out forgets browser access to history. Save links first.

## Optional services

Copy server/.env.example to server/.env and supply your own MongoDB URI for persistent completed archives. Restart the backend. Without MongoDB the history disappears on restart. Live rooms are in memory. Add an OpenRouter key and available model for generated summaries, translation and AI assistance. AI can receive transcript content. Local results are keyword-based excerpts and suggestions. Always check original evidence. Archive Hexy is literal search. The local heuristics for decisions and actions use English keywords.

## Limits and verification

Demo profiles use browser secrets without verified accounts. Use sample content. Do not expose this server publicly. Production deployment needs authentication, access and retention controls, HTTPS, restricted origins, rate limits, TURN and load testing. The eight-person limit has not been load tested. Passing a localhost invite to another device will not work. Tamil font included for reports. Other scripts depend on available system fonts. Non-Latin PDF lines are rendered as images.

Run node --test notes.test.js inside server. For the optional browser test, start both apps on the default ports with no external services, install Python Playwright and its Chromium browser, and run python tests/browser.py from this folder. The test uses simulated media and creates sample meeting records. Use npm run build in client for the production frontend build. Older documents in docs/previous are historical.
