# কোড দিয়ে বাংলা কার্টুন ভিডিও বানানোর গাইড

কোনো AI ছবি বা AI ভিডিও নয়—সব চরিত্র আর পরিবেশ **SVG কোড** দিয়ে আঁকা, অ্যানিমেশন **JavaScript** দিয়ে, ফ্রেম ক্যাপচার হয় **Headless Chromium (Playwright)** দিয়ে, আর ভিডিও জোড়া লাগে **ffmpeg** দিয়ে।  
আউটপুট: **1920×1080 (Full HD), 25 fps, H.264 + AAC MP4**, বাংলা সাবটাইটেলসহ।

---

## ১. দ্রুত শুরু — AI এজেন্ট দিয়ে নতুন ভিডিও বানানো

যেকোনো AI কোডিং এজেন্টে (Antigravity, Claude Code, Cursor, Codex, Gemini CLI) এই `video` ফোল্ডারটি খোলো। এজেন্ট নিজে থেকেই `AGENTS.md` পড়ে সব নিয়ম বুঝে নেবে।

### ধাপ ১: ফোল্ডারে ফাইল রাখো
`inputs/` এর ভেতরে নতুন গল্পের নামে একটি ফোল্ডার বানাও (যেমন `inputs/golpo2/`):
```
inputs/golpo2/
  ├── voice.mp3      ← তোমার ভয়েসওভার (mp3 / wav / m4a) [ঐচ্ছিক]
  └── script.md      ← গল্পের স্ক্রিপ্ট [ঐচ্ছিক, voice.mp3 থাকলে এজেন্ট বানিয়ে নিতে পারে]
```

### ধাপ ২: নিচের যেকোনো একটি প্রম্পট কপি করে এজেন্টকে দাও

#### (ক) শুধু ভয়েসওভার (`voice.mp3`) আছে — স্ক্রিপ্ট এজেন্ট বানাবে
```text
inputs/golpo2/ ফোল্ডারে voice.mp3 আছে। আগে অডিও শুনে script.md জেনারেট করে নাও, তারপর AGENTS.md পড়ে সেই অনুযায়ী সম্পূর্ণ নতুন চরিত্র ও পরিবেশসহ কার্টুন ভিডিও বানাও। আমার ভয়েসওভারই ব্যবহার করবে, TTS না। কাজ শেষে কয়েকটা ফ্রেম দেখে মিলিয়ে নিও, তারপর output ফাইলের পাথ জানাও।
```

#### (খ) স্ক্রিপ্ট (`script.md`) আর ভয়েসওভার (`voice.mp3`) দুটোই আছে
```text
inputs/golpo2/ ফোল্ডারে script.md আর voice.mp3 আছে। AGENTS.md পড়ে সেই অনুযায়ী সম্পূর্ণ নতুন চরিত্র ও পরিবেশসহ কার্টুন ভিডিও বানাও। আমার ভয়েসওভারই ব্যবহার করবে, TTS না। কাজ শেষে কয়েকটা ফ্রেম দেখে মিলিয়ে নিও, তারপর output ফাইলের পাথ জানাও।
```

#### (গ) শুধু স্ক্রিপ্ট (`script.md`) আছে — ফ্রি বাংলা TTS দিয়ে কণ্ঠ বানাবে
```text
inputs/golpo2/ ফোল্ডারে script.md আছে। AGENTS.md পড়ে সেই অনুযায়ী সম্পূর্ণ নতুন চরিত্র ও পরিবেশসহ কার্টুন ভিডিও বানাও। প্রতিটি চরিত্রের জন্য আলাদা বাংলা TTS কণ্ঠ ব্যবহার করবে। কাজ শেষে কয়েকটা ফ্রেম দেখে মিলিয়ে নিও, তারপর output ফাইলের পাথ জানাও।
```

#### (ঘ) কোনো ফাইল নেই — গল্পও এজেন্ট লিখবে
```text
"[এখানে গল্পের বিষয় বা শিরোনাম লেখো]" — এই বিষয়ে ৫ মিনিটের একটা বাংলা রূপকথার গল্প লিখে inputs/golpo2/script.md-এ সংরক্ষণ করো। তারপর AGENTS.md পড়ে নতুন চরিত্র ও পরিবেশসহ বাংলা TTS দিয়ে সম্পূর্ণ কার্টুন ভিডিও বানাও এবং ফ্রেম যাচাই করে output ফাইলের পাথ জানাও।
```

#### (ঙ) তৈরি ভিডিওতে কোনো দৃশ্য বা ভুল ঠিক করতে চাইলে
```text
output/golpo2.mp4 এর ০:৪৫ সেকেন্ডে [সমস্যাটা লেখো, যেমন: চরিত্রের মুখের দিক / সাবটাইটেল টাইমিং / হাঁটা] ঠিকমতো হয়নি। ওই অংশের ফ্রেম দেখে ঠিক করে পুনরায় রেন্ডার করো।
```

---

## ২. স্ক্রিপ্ট (`script.md`) লেখার নিয়ম

নমুনা ফাইল: [`inputs/example/script.md`](inputs/example/script.md) বা [`inputs/fashi/script.md`](inputs/fashi/script.md)।  
চরিত্রের চেহারা আর পরিবেশের বিবরণ যত স্পষ্ট লিখবে, ভিডিও তত সুন্দর হবে।

```markdown
# গল্পের শিরোনাম

## চরিত্র
- কথক: গল্প বলেন
- রাজু: ১০ বছরের গ্রামের ছেলে, কালো ছোট চুল, নীল পাঞ্জাবি, বাদামি প্যান্ট
- দাদু: বয়স্ক, সাদা চুল ও দাড়ি, সাদা পাঞ্জাবি, কালো কোটি

## দৃশ্য ১: গ্রামের উঠোন, সকাল (মাটির ঘর, খড়ের চাল, মুরগি, গরু, আমগাছ)
কথক: এক ছোট্ট গ্রামে থাকত রাজু নামের এক ছেলে।
রাজু: দাদু, আজ আমি বনে যাব!
দাদু: সাবধানে যেও, বনে অনেক বিপদ।

## দৃশ্য ২: ঘন জঙ্গল, দুপুর
কথক: বনের ভেতর রাজু দেখল এক সোনালি হরিণ।
```

**ভয়েসওভার রেকর্ড করার টিপস:** স্ক্রিপ্টের লাইনগুলো একই ক্রমে পড়ো, আর প্রতিটি বাক্যের পর ~০.৫ সেকেন্ড বিরতি দাও—তাহলে অডিও-সাবটাইটেল ও লিপ-সিংক একদম নিখুঁতভাবে মিলে যায়।

---

## ৩. নিজে টার্মিনালে চালানোর কমান্ড

### একবারের সেটআপ
```bash
pip3 install edge-tts numpy scipy
npm install
# Playwright-এর ব্রাউজার না থাকলে:
npx playwright install chromium-headless-shell
```

### ভয়েসওভার মোড (নিজের অডিও দিয়ে)
```bash
python3 tools/align_voice.py stories/fashi.json inputs/fashi/voice.mp3
node tools/render.mjs fashi --preview 1.5,10,40,160    # স্থির ছবি দেখে যাচাই
node tools/render.mjs fashi --workers 6                # ফাইনাল ভিডিও -> output/fashi.mp4
```

### TTS মোড (ফ্রি বাংলা কণ্ঠ দিয়ে)
```bash
python3 tools/build_audio.py stories/rupa.json
node tools/render.mjs rupa --preview 5,20,40
node tools/render.mjs rupa --workers 6                 # ফাইনাল ভিডিও -> output/rupa.mp4
```

### নির্দিষ্ট অংশ টেস্ট রেন্ডার (যেমন ১০ থেকে ২৫ সেকেন্ড)
```bash
node tools/render.mjs fashi --workers 4 --from 10 --to 25
```

---

## ৪. প্রজেক্টের ফাইল কাঠামো

| ফাইল / ফোল্ডার | কাজ |
|---|---|
| `AGENTS.md` | যেকোনো AI এজেন্টের জন্য মূল নির্দেশিকা ও কোয়ালিটি নিয়ম |
| `inputs/<name>/` | তোমার দেওয়া `script.md` ও `voice.mp3` |
| `stories/<name>.json` | পুরো ভিডিওর টাইমলাইন: চরিত্র, দৃশ্য, ক্যামেরা, আবেগ, অঙ্গভঙ্গি, হাঁটা |
| `tools/align_voice.py` | নিজের ভয়েসওভার অ্যালাইন করে `mix.wav` + `timeline.json` বানায় |
| `tools/build_audio.py` | বাংলা TTS (`edge-tts`) + মিউজিক + SFX দিয়ে `mix.wav` + `timeline.json` বানায় |
| `tools/render.mjs` | সমান্তরালে Chromium-এ ফ্রেম রেন্ডার → `ffmpeg` → `output/<name>.mp4` |
| `renderer/characters.js` | পাপেট চরিত্র — সামনে / পাশ / পেছন ভিউ, IK হাত ও পা, নানা পোশাক |
| `renderer/props.js` | ৭০+ অ্যানিমেটেড প্রপ (গাছপালা, পশুপাখি, ঘরবাড়ি, রাজকীয় জিনিস) |
| `renderer/backgrounds.js` | রেডিমেড সব পরিবেশ (`{ g, fg, update(t) }`) |
| `renderer/engine.js` | `renderFrame(t)` — ক্যামেরা, ঘোরা, হাঁটা, লিপ-সিংক, পলক, আবহাওয়া, সাবটাইটেল |

---

## ৫. রেডিমেড পরিবেশ ও চরিত্র অপশন

### পরিবেশ (`scenes.<id>.background`)
- `castle` — দুর্গ, গ্রাম, বায়ুকল, নদী, ভেড়া-গরু-পাখি (দিন)
- `throne` — রাজসভা, ঝাড়বাতি, প্রহরী, ঘুমন্ত বিড়াল
- `forest` — জঙ্গল (`variant`: `day` | `storm` | `sunset`), ঝর্ণা, পুকুর, হরিণ, খরগোশ, পেঁচা
- `prison_cell` — কনডেমড সেল ও করিডর (`variant`: `night` | `eclipse_start` | `eclipse_half` | `dawn`)
- `factory` — নারায়ণগঞ্জের সুতার কারখানা, চিমনি ধোঁয়া, সাদা গাড়ি
- `courtroom` — আদালত, ঘূর্ণায়মান সিলিং ফ্যান, বিচারকের আসন
- `fair` — গ্রামের মেলা, ঘূর্ণায়মান রঙিন নাগরদোলা, দোকান ও জোনাকি
- `river` — আঁকাবাঁকা নদী, বৈঠা বেয়ে চলা নৌকা ও মাঝি, তালগাছ ও বক

### চরিত্রের পোশাক ও সাজ (`characters.<id>.look`)
- `outfit`: `gown` | `tunic` | `robe` | `uniform` (কারারক্ষী/পুলিশ) | `panjabi` (বাংলাদেশি পাঞ্জাবি; `vest: "#hex"` দিয়ে কোটি যোগ করা যায়) | `suit` (স্যুট-টাই)
- `hairStyle`: `long` | `wavy` | `short`
- এক্সেসরিজ: `crown: true`, `cap: "#hex"` (+ `capStyle: "guard"`), `beard: true`, `moustache: true`

### প্রতিটি বিট (`beats[]`) এর অপশন
- **camera:** `wide`, `face:<id>`, `close:<id>`, `medium:<id>`, `full:<id>`, `two:<a>,<b>`, `zoom:<z>,<x>,<y>`
  - অ্যানিমেটেড জুম/প্যান: `"camera": ["wide", "face:anwar"]` (+ ঐচ্ছিক `"cameraDur"`, `"cameraDelay"`)
  - ধীরে জুম: `"push": 1.08`
- **view:** `{"kashem": "front" | "back" | "left" | "right"}` (ঘোরার সময় ৩/৪ ভিউ হয়ে স্বাভাবিকভাবে ঘোরে)
- **walk:** `{"kashem": {"from": 2150, "to": 1340, "delay": 0.2}}`
- **look:** `{"kashem": "anwar" | "camera"}`
- **emotion:** `neutral`, `happy`, `angry`, `sad`, `scared`, `surprised`
- **gesture:** `rest`, `open`, `cross`, `stop`, `point`, `wave`, `heart`, `scared`, `celebrate`, `flute`, `think`, `hips`
- **অন্যান্য:** `"thunder": true`, `"title": true`, `"ending": true`
- **বাংলা TTS কণ্ঠ:** `bn-BD-NabanitaNeural` (নারী), `bn-BD-PradeepNeural` (পুরুষ), `bn-IN-TanishaaNeural` (নারী), `bn-IN-BashkarNeural` (পুরুষ)
