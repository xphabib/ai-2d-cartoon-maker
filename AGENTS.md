# AGENTS.md — কোড দিয়ে বাংলা কার্টুন ভিডিও বানানোর নির্দেশিকা (যেকোনো AI এজেন্টের জন্য)

> This file is the single source of truth for any AI coding agent (Claude Code, Cursor, Codex,
> Gemini CLI, Antigravity, Copilot …) working in this repo. Read it fully before doing anything.

## 1. What this project is
A **code-only 2D cartoon video pipeline** (Bengali fairy-tale style, like "Bengali Fairy Tales" on YouTube).
- Characters and backgrounds are **SVG drawn in JavaScript**. **Never** use AI-generated images/video, stock images or external image files.
- Animation = a pure function `renderFrame(t)` in the browser; headless Chromium (Playwright) screenshots every frame; **ffmpeg** encodes the MP4.
- Output: 1920×1080, 25 fps, H.264 + AAC, Bengali subtitles burned in.

## 2. Files
| Path | Purpose |
|---|---|
| `stories/<name>.json` | The whole video: characters, scenes, beats (one beat ≈ one spoken line) |
| `tools/align_voice.py` | Aligns user's `voice.(mp3|wav|m4a)` (explicit `audioStart`/`audioEnd` or RMS silence detection) → `build/<name>/mix.wav` + `timeline.json` |
| `tools/build_audio.py` | TTS (edge-tts) per line → `build/<name>/mix.wav` + `timeline.json` (beat timing + lip-sync envelope) |
| `tools/render.mjs` | Renders frames in parallel → `output/<name>.mp4`. `--preview 5,12.5` writes PNG stills to `build/<name>/` |
| `renderer/characters.js` | Puppet characters: FRONT / SIDE (profile) / BACK views, IK arms, IK legs |
| `renderer/engine.js` | Timeline, turning (angle-based), walking gait, camera, lip-sync, blinking, subtitles, weather |
| `renderer/backgrounds.js` | Scenes: `castle`, `throne`, `forest(day|storm|sunset)`, `prison_cell(night|eclipse_start|eclipse_half|dawn)`, `factory`, `courtroom`, `fair`, `river`; each returns `{ g, fg, update(t) }` |
| `renderer/props.js` | 70+ reusable props: trees, flowers, animals (birds, deer, rabbit, ducks…), houses, royal items |
| `inputs/<name>/` | User inputs: `script.md` (or .txt) + `voice.mp3` (optional voiceover) |

## 3. Commands
```bash
pip3 install edge-tts numpy scipy && npm install         # one-time
python3 tools/build_audio.py stories/<name>.json         # audio + timeline
node tools/render.mjs <name> --preview 3,10,25           # check stills (look at the PNGs!)
node tools/render.mjs <name> --workers 6                 # full render -> output/<name>.mp4
```
If Playwright's Chromium is missing, `render.mjs` falls back to any cached `chromium_headless_shell-*`; otherwise run `npx playwright install chromium-headless-shell`.

## 4. Story JSON format (see `stories/rupa.json` for a full example)
```jsonc
{
  "title": "…", "channel": "আমার রূপকথা", "fps": 25, "width": 1920, "height": 1080,
  "characters": {
    "narrator": { "name": "কথক", "voice": "bn-IN-BashkarNeural", "rate": "-8%", "pitch": "-4Hz" },
    "raju": { "name": "রাজু", "voice": "bn-BD-PradeepNeural",
      "look": { "type": "male|female", "skin": "#hex", "hair": "#hex", "hairShade": "#hex",
                "hairStyle": "long|wavy|short", "outfit": "gown|tunic|robe|uniform|panjabi|suit",
                "dress": "#hex", "dressShade": "#hex", "trim": "#hex", "panel": "#hex", "vest": "#hex",
                "pants": "#hex", "eyes": "#hex", "crown": true, "cap": "#hex", "capStyle": "guard", "beard": true, "moustache": true } }
  },
  "scenes": {
    "forest_day": { "background": "forest", "variant": "day",
                    "cast": { "raju": { "x": 800, "y": 1000, "scale": 1.12 } } }
  },
  "beats": [
    { "scene": "forest_day", "duration": 3.5, "title": true, "camera": "wide" },
    { "scene": "forest_day", "speaker": "raju", "text": "দাদু, আজ আমি বনে যাব!",
      "camera": ["wide", "close:raju"], "emotion": { "raju": "happy" },
      "gesture": { "raju": "wave" }, "view": { "raju": "right" },
      "walk": { "raju": { "from": -200, "to": 900, "delay": 0.3 } }, "look": { "raju": "dadu" } }
  ]
}
```
Beat fields:
- `speaker` + `text` (spoken line, also the subtitle) **or** `duration` (silent beat, seconds).
- `camera`: `wide` · `face:<id>` · `close:<id>` · `medium:<id>` · `full:<id>` · `two:<a>,<b>` · `zoom:<z>,<x>,<y>`. An array `[from, to]` animates a zoom/pan across the beat (`cameraDur`, `cameraDelay` optional). Without an array, `push` (e.g. 1.08) gives a slow push-in. The camera follows walking characters automatically.
- `emotion`: neutral, happy, angry, sad, scared, surprised. **Persists** within a scene until changed.
- `gesture`: rest, open, cross, stop, point, wave, heart, scared, celebrate, flute, think, hips. Lasts **one beat**. Speakers with `rest` get automatic talking hand motion.
- `view`: front, back, left, right. **Persists** within a scene. Changes are animated as real turns (front → 3/4 → side → 3/4 back → back).
- `walk`: `{ id: { to, from?, delay?, dur? } }`. Walking is always in side view with planted feet; the character turns first, then walks. Off-screen = x < -150 or x > 2070.
- `look`: `{ id: "<otherId>" | "camera" }`. By default listeners look at the speaker.
- `thunder: true` (storm scenes), `title: true` (title card), `ending: true` (end card).
- Voices (free edge-tts): `bn-BD-NabanitaNeural` (F), `bn-BD-PradeepNeural` (M), `bn-IN-TanishaaNeural` (F), `bn-IN-BashkarNeural` (M); tune with `rate` / `pitch`.

Staging guidelines (match the reference style):
- Change shots every ~3–5 s. Mix wide / medium / close / face shots. Use `[from, to]` zooms for drama.
- Characters stand on the ground line y ≈ 960–1010, x between 300 and 1650, scale 1.1–1.2 (≈0.95 for distant).
- Two characters talking → put them in side view facing each other (`left` / `right`), or front view (heads auto-turn).
- Enter and exit scenes by walking. Don't let a beat start with a character halfway through a turn.

## 5. WORKFLOW: user gives `inputs/<name>/script.md` (+ optional `voice.mp3`)
1. **Read the script.** Extract: title, characters (with appearance), scenes/locations, and the ordered list of lines `speaker: text`.
2. **Characters.** Map each description onto `look` parameters. If a look can't be expressed (e.g. a child, an old man with a stick, an animal like a golden deer, saree/panjabi clothes), **extend `renderer/characters.js`** with new parameters / outfits / hairstyles. You must implement all three views (front, side, back) and keep the anatomy landmarks consistent (§7).
3. **Environments.** Reuse `castle` / `throne` / `forest` where they fit. For new places (village courtyard, market, river ghat, house interior, school…), add a new builder in `renderer/backgrounds.js` using `renderer/props.js`, returning `{ g, fg, update(t) }`. Make them dense: many trees, plants, animals and tiny details. Movable things animate in `update(t)`; static things never change (§7).
4. **Write `stories/<name>.json`.** One beat per script line, plus silent beats for entrances, exits and establishing shots. Add camera, emotion, gesture, view, walk.
5. **Audio.**
   - No voiceover → `python3 tools/build_audio.py stories/<name>.json` (TTS).
   - **Voiceover given → use the user's audio, NOT TTS.** Run `python3 tools/align_voice.py stories/<name>.json inputs/<name>/voice.mp3` instead of `build_audio.py`. (If only `voice.mp3` is given without `script.md`, listen/transcribe `voice.mp3` first and generate `inputs/<name>/script.md`.)
6. **Preview** 8–15 stills across the timeline with `--preview` and **look at them**. Fix framing, overlaps, characters hidden behind props or the subtitle bar, and wrong facing.
7. **Render** the full video, then extract frames around every walk, turn and close-up (`ffmpeg -ss T -t 1 -i output/<name>.mp4 -vf "fps=8,tile=4x2" x.jpg`) and inspect them. Fix anything unnatural and re-render.
8. Report the output path and anything you couldn't do.

### `tools/align_voice.py` spec (voiceover mode)
- Input: `stories/<name>.json` + `inputs/<name>/voice.(mp3|wav|m4a)`. Output: the same `build/<name>/timeline.json` + `mix.wav` that `build_audio.py` produces, so `render.mjs` works unchanged.
- Split the voiceover into spoken segments with silence detection (`ffmpeg silencedetect` or a numpy RMS gate; tune the threshold and minimum silence ≈ 0.35 s). Map segments to the spoken beats **in order**. If the counts differ, merge the shortest gaps or split the longest segments until they match, and print a warning table (beat, text, start, end) for the user to verify.
- Optional, more accurate: if `faster-whisper` is installed, transcribe with word timestamps (language `bn`) and align by fuzzy text match.
- Set each beat's `audioStart` / `audioEnd` from its segment and compute `env` (per-frame RMS, same as `envelope()` in `build_audio.py`). Silent beats (`duration`) keep their own length. Beat `start` / `end` should wrap the speech with ~0.3 s lead and ~0.4 s tail without shifting the audio, i.e. **the timeline follows the voiceover, not the other way round**.
- `mix.wav` = the original voiceover (untouched timing) + procedural background music ducked under speech (reuse `music()` from `build_audio.py`) + rain/thunder for storm scenes.

## 6. How to make the user's request work (what to tell the agent)
A user can simply say:
> `inputs/<name>/` ফোল্ডারে script.md আর voice.mp3 আছে। AGENTS.md পড়ে সেই অনুযায়ী সম্পূর্ণ নতুন কার্টুন ভিডিও বানাও।

## 7. Quality rules (lessons learned — do NOT regress)
- **No paper-flip turns.** Never squash a character's scaleX toward 0. Turns go through 3/4 views (`drawFromAngle` in engine.js).
- **No sliding or "flying" walks.** The leg phase comes from distance travelled; the stance foot stays planted (`footAt` + `legIK`). Hips bob down at double support. Arms swing opposite to the legs. Skirt hems stay on the ground (scaled from the waist).
- **Side-view anatomy** must follow the landmarks in `sideHead()`: crown (0,-492), forehead (45,-455), nose tip (≈59,-413), lips (≈50,-392), chin (≈40,-367), ear (-4,-426), eye (31,-431). Beards sit on the jaw and leave the lips free; moustaches go under the nose; the mouth shape sits at the lip edge (`mouthPathSide`).
- Front-view heads turn toward the speaker (feature shift + far-eye narrowing). Characters blink, breathe and sway when idle.
- Backgrounds: `update(t)` must be a **pure function of t** (no Math.random at runtime, no accumulated state). Frames are rendered out of order on parallel workers. Use the seeded `rng()` at build time only.
- Performance budget: < ~3500 SVG elements per scene, no SVG filters (blur etc.).
- Keep the region x 200–1750, y 380–1000 free of foreground (`fg`) objects. Characters walk there.
- Always verify visually (stills + frame strips) before reporting done.
