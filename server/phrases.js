// Small, deterministic classroom glossary. Never fabricate a translation.
const rows = [
  ["Hello", "வணக்கம்", "こんにちは"],
  ["Thank you", "நன்றி", "ありがとうございます"],
  ["Can you hear me?", "என் குரல் கேட்கிறதா?", "私の声が聞こえますか？"],
  [
    "Please repeat that.",
    "தயவுசெய்து மீண்டும் சொல்லுங்கள்.",
    "もう一度言ってください。",
  ],
  [
    "I need another example.",
    "எனக்கு இன்னொரு உதாரணம் வேண்டும்.",
    "別の例をお願いします。",
  ],
  ["When does it start?", "எப்போது தொடங்கும்?", "いつ始まりますか？"],
  ["When is the deadline?", "கடைசி தேதி எப்போது?", "締め切りはいつですか？"],
  [
    "When is the report due?",
    "அறிக்கையை எப்போது சமர்ப்பிக்க வேண்டும்?",
    "レポートの提出期限はいつですか？",
  ],
  [
    "The report is due on Thursday.",
    "அறிக்கையை வியாழக்கிழமை சமர்ப்பிக்க வேண்டும்.",
    "レポートの提出期限は木曜日です。",
  ],
  [
    "I will send the final report by Thursday.",
    "இறுதி அறிக்கையை வியாழக்கிழமைக்குள் அனுப்புவேன்.",
    "木曜日までに最終報告書を送ります。",
  ],
  [
    "We agreed to launch the project on Friday.",
    "வெள்ளிக்கிழமை திட்டத்தைத் தொடங்க ஒப்புக்கொண்டோம்.",
    "金曜日にプロジェクトを開始することで合意しました。",
  ],
  [
    "The meeting starts at ten.",
    "கூட்டம் பத்து மணிக்குத் தொடங்கும்.",
    "会議は十時に始まります。",
  ],
  [
    "Do you have any questions?",
    "ஏதேனும் கேள்விகள் உள்ளனவா?",
    "質問はありますか？",
  ],
];
const norm = (text) =>
  text
    .normalize("NFC")
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, " ")
    .trim();
const index = new Map(rows.flatMap((row) => row.map((v) => [norm(v), row])));
for (const [alias, n] of [
  ["What is the deadline", 6],
  ["When is it due", 6],
  ["காலக்கெடு எப்போது", 6],
  ["What is the report deadline", 7],
  ["When should we submit the report", 7],
  ["Can you give another example", 4],
])
  index.set(norm(alias), rows[n]);
export const concept = (text) => index.get(norm(text))?.[0];
export const phrase = (text, language) =>
  index.get(norm(text))?.[["English", "Tamil", "Japanese"].indexOf(language)];
