# HiveMeet — research preparation guide
## Working title
**HiveMeet: Speaker-Attributed Meeting Documentation and Adaptive Evidence-Based Question Selection Without Generative Language Models**

## Contribution to investigate (not a claim of established novelty)
A local meeting workflow integrates speech-to-text, participant-attributed chronological documentation, rule-based adaptive query selection and evidence retrieval. The report avoids automatic abstractive summaries: it shows the captured words under each participant account, with consecutive utterances combined. Nectra suggests only questions supported by detected content. User-selected questions map to specific categories, or a participant's recorded statements. Manual evidence search remains optional. Timestamp and source IDs remain in meeting data to support auditing. No external LLM call is required in the local portable build.

### Architecture
Participant microphone (with consent) → local English Whisper recognition → participant-associated timestamped notes → ordered transcript → adaptive rules for question categories → selected evidence-backed answer → optional PDF transcript and downloadable offline reader.

Speaker attribution is by authenticated meeting participant/microphone stream, not acoustic speaker diarization. Multiple people speaking into one participant's microphone cannot be separated reliably. Other languages may use browser recognition (potential online processing), so do not claim all multilingual input is offline. Speech recognition and rules can miss or misclassify information. Unconfirmed commitments must not be represented as confirmed decisions.

## Research questions
1. Does dynamic question selection reduce irrelevant question choices versus a fixed question menu?
2. Does it improve time to retrieve a correct answer versus manual keyword search?
3. Does exported speaker-wise documentation preserve recorded entries and speaker association?
4. How do speech clarity, accent, overlapping speech and noise affect transcript accuracy and downstream answering?

## Existing foundations (not original inventions)
- Radford et al., *Robust Speech Recognition via Large-Scale Weak Supervision*, ICML 2023, PMLR 202:28492–28518. https://proceedings.mlr.press/v202/radford23a.html
- Robertson and Zaragoza, *The Probabilistic Relevance Framework: BM25 and Beyond*, Foundations and Trends in Information Retrieval 4(1–2), 2009. https://doi.org/10.1561/1500000019
These are starting references, not a comprehensive literature review. The present contribution is the design/integration of the workflow; do not claim invention of Whisper, BM25, speech recognition, or extractive retrieval. Compare recent meeting QA and summarization systems before asserting novelty.

## Reproducible development evaluation
From the project directory with Node 24+:
    node --test server/notes.test.js
    node tests/evidence.mjs
    node tests/stress.mjs
    node tests/portable-final.mjs
    node tests/transcript-report.mjs
    node tests/approved-controls.mjs
    node tests/transcript-search.mjs
    node research/evaluate.mjs

The last command writes synthetic-results.json with expected question presence, required/forbidden answer tokens, evidence row validity and actual in-process timing. This is a developer-authored deterministic smoke test—not a held-out corpus, human evaluation, end-to-end latency measurement or general accuracy claim. Do not use the resulting percentage as real-world accuracy.

## Before publication: independent experiment checklist
- Obtain institutional approval if required and informed participant consent. Do not publish raw recordings or private transcript text. Use anonymized participant IDs.
- Collect at least several consented short meetings across Team, Classroom and Interview modes; decide and report sample size and exclusions before measuring. Include quiet and noisy conditions and separate-microphone vs shared-microphone scenarios.
- Create an independently transcribed reference and speaker-associated utterance labels. Measure word error rate (substitutions + deletions + insertions divided by reference word count), speaker association accuracy, utterance retention and timestamp alignment. If timestamps are hidden in report, verify via internal source rows.
- Ask independent reviewers to label present/absent question categories and answer relevance/completeness using the original reference. Measure question-offer precision, recall and F1; answer correctness and unsupported answer rate. State denominators and abstentions. Record inter-reviewer agreement or adjudication.
- Compare fixed category menu, manual keyword search and adaptive menu on the same meeting scripts with order counterbalanced; measure correct-answer task completion time and user satisfaction.
- Report model/version, CPU/RAM, OS, recording conditions, hardware and model file checksum. Separate speech recognition latency from answer retrieval latency and end-to-end response.
- Estimate actual external API bill only if making API cost comparisons; local processing still has hardware and electricity costs.
- Report failures, ambiguity, multi-speaker shared mic limitation, possible hallucinations, language limitations, and limitations of rule-based extraction. Do not misrepresent demonstration samples as experimental results.
- Complete a recent related-work review and compare comparable baselines. Confirm venue requirements, author consent and disclosure rules; acceptance is never guaranteed.

## Suggested paper structure
Abstract; introduction and problem; related work; system architecture; question-selection and transcript algorithms; evaluation protocol; independently measured results; limitations and privacy; conclusion; references. Leave empirical result tables blank until measurements exist.
