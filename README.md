# HiveMeet with ZeroToken

See START-HERE.txt for the live demo. The prebuilt Windows launcher runs server/hivemeet.cjs and client/dist. The local server binds to loopback and uses memory-only rooms.

To develop, install dependencies with npm ci separately in client and server. Build the client with npm run build in client. Run node server/local.js from the project root. Rebuild the portable server after changes using server/BUILD-PORTABLE.txt.

Run node --test server/notes.test.js and node tests/rooms.mjs. With Python Playwright and Chromium installed, start the portable server on port 5173 and run tests/browser.py, tests/recap.py, tests/guide.py and tests/tone.py. Set CHROME_BIN to the Chromium path.

## What runs locally
server/zerotoken.js contains selected functions from ZeroToken 026e7ad (retrieve, quote and digest). Nectra uses BM25 to order eligible matches, checks excerpt text against the recorded source and groups rule-tagged events. A match does not verify the speaker's claim. Suggestions require human review. English heuristics can miss context, ambiguous negation and corrections. The assistant does not provide general reasoning. The local launcher forces external LLM routing off. The older Focus build already made zero LLM calls in local mode. The optional developer server may contact a provider when configured. Browser speech recognition may use external services.

The classroom server binds to this computer. After shutdown use the saved offline HTML, not an archive URL. Download reports before exit. This is a presentation build, not an authenticated public hosting service.

When changing the assistant, regenerate the standalone reader from the project root with esbuild client/offline-entry.js --bundle --minify --outfile=client/src/offline-reader.js before building the client. Rebuild the portable server separately. The included browser and server bundles are prebuilt.

## Checks
After installing developer dependencies run node tests/local-routing.mjs and python tests/local-review.py alongside the checks above. The latter needs the running local server. The provider comparison intercepts upstream requests before transmission. No model quality, cost or competitor benchmark is implied. Synthetic fixtures are development cases. No participant study has been conducted.

## Final adaptive meeting intelligence revision
The shared rules in server/guided.js create speaker-wise transcripts, optional evidence-based summaries and
question choices for the live room, archive and offline reader. The rules
classify individual sentences, retain substantive recorded discussion,
identify actual mentioned dates and financial topics, and provide direct
answers with the recorded speaker; source timestamps are kept internally. Confirmed and tentative items
are kept separately. Buttons only appear when their category has content.
No generative LLM, API key, or additional dependency is required.
The portable server and existing prebuilt client/offline reader were
patched to match source because package installation/rebuilding was not
available in the test environment. Developer builds can regenerate them.
Run node --test server/notes.test.js and node tests/portable-final.mjs
from the project directory (Node 24).

## Speaker-wise edition
The primary completed-meeting report is the chronological speaker transcript. Consecutive utterances attributed to the same participant are joined without rewriting; repeated statements remain. The PDF transcript contains meeting metadata, participants and conversational text, while attendance is a separate report. The archived and offline displays provide the same transcript and question choices. No diarization is performed for shared microphones. See research/RESEARCH-GUIDE.md and FACULTY-DEMO.txt.

## Approved interface simplification
The nine user-approved changes are applied in the portable and source client.
Dashboard history search uses the same local owner key and previous owned
completed-meeting scope as the old in-room history search. Pending task
carry-forward is preserved under Tasks. Local history still disappears when
the portable server stops; saved offline HTML remains readable.
Run node tests/approved-controls.mjs and node tests/portable-final.mjs.
