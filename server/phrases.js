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
  ["Good morning", "காலை வணக்கம்", "おはようございます"],
  ["Good evening", "மாலை வணக்கம்", "こんばんは"],
  ["How are you?", "நீங்கள் எப்படி இருக்கிறீர்கள்?", "お元気ですか？"],
  ["I am fine", "நான் நன்றாக இருக்கிறேன்", "元気です。"],
  ["What is your name?", "உங்கள் பெயர் என்ன?", "お名前は何ですか？"],
  ["Nice to meet you", "உங்களைச் சந்தித்ததில் மகிழ்ச்சி", "お会いできてうれしいです。"],
  ["Can you see my screen?", "என் திரை தெரிகிறதா?", "私の画面が見えますか？"],
  ["Please share your screen", "உங்கள் திரையைப் பகிரவும்", "画面を共有してください。"],
  ["Please mute your microphone", "உங்கள் மைக்ரோஃபோனை அணைக்கவும்", "マイクをミュートしてください。"],
  ["Please speak slowly", "தயவுசெய்து மெதுவாகப் பேசுங்கள்", "ゆっくり話してください。"],
  ["I cannot hear you", "உங்கள் குரல் எனக்குக் கேட்கவில்லை", "声が聞こえません。"],
  ["I have a question", "எனக்கு ஒரு கேள்வி உள்ளது", "質問があります。"],
  ["I understand", "எனக்குப் புரிகிறது", "分かりました。"],
  ["I do not understand", "எனக்குப் புரியவில்லை", "分かりません。"],
  ["Let us start the meeting", "கூட்டத்தைத் தொடங்கலாம்", "会議を始めましょう。"],
  ["Thank you everyone", "அனைவருக்கும் நன்றி", "皆さん、ありがとうございます。"],
  ["See you tomorrow", "நாளை சந்திப்போம்", "また明日。"],
  ["Goodbye", "போய் வருகிறேன்", "さようなら。"],
];
const norm = (text) =>
  text
    .normalize("NFC")
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, " ")
    .trim();
const index = new Map(rows.flatMap((row) => row.map((v) => [norm(v), row])));
for (const [alias, n] of [
  ["Hi", 0], ["Thanks", 1], ["I can t hear you", 23], ["I don t understand", 26],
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
