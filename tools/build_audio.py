#!/usr/bin/env python3
"""
Step 1 of the pipeline: voices + audio mix + timeline.

  python3 tools/build_audio.py stories/rupa.json

Creates build/<story>/:
  voice/beat_XX.mp3   - Bengali TTS for every dialogue line (free, edge-tts)
  mix.wav             - voices + procedural background music + rain/thunder SFX
  timeline.json       - beat timings + per-frame mouth (lip-sync) envelope
"""
import asyncio, hashlib, json, os, subprocess, sys
import numpy as np
import edge_tts
from scipy.signal import butter, sosfilt

SR = 44100
LEAD, TAIL = 0.35, 0.55          # silence before / after each spoken line (sec)


def decode(path):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-f", "f32le", "-ac", "1",
                          "-ar", str(SR), "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32).copy()


async def tts(text, voice, rate, pitch, out):
    if os.path.exists(out) and os.path.getsize(out) > 0:
        return
    await edge_tts.Communicate(text, voice, rate=rate, pitch=pitch).save(out)


def envelope(sig, fps):
    hop = SR // fps
    n = int(np.ceil(len(sig) / hop))
    rms = np.array([np.sqrt(np.mean(sig[i * hop:(i + 1) * hop] ** 2) + 1e-12) for i in range(n)])
    ref = np.percentile(rms, 92) + 1e-9
    env = np.clip(rms / ref, 0, 1)
    env[env < 0.12] = 0
    return [round(float(v), 2) for v in env]


# ---------------------------------------------------------------- music ----
NOTE = {n: i for i, n in enumerate(["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"])}


def freq(name, octave):
    return 440.0 * 2 ** ((NOTE[name] + 12 * (octave + 1) - 69) / 12)


def bell(f, dur, amp):
    t = np.arange(int(dur * SR)) / SR
    env = np.exp(-t * 3.2) * np.minimum(1, t * 200)
    s = np.sin(2 * np.pi * f * t) + 0.35 * np.sin(2 * np.pi * 2 * f * t) + 0.12 * np.sin(2 * np.pi * 3.01 * f * t)
    return amp * env * s


def pad(f, dur, amp):
    t = np.arange(int(dur * SR)) / SR
    env = np.minimum(1, t / 0.4) * np.minimum(1, (dur - t) / 0.4)
    s = np.sin(2 * np.pi * f * t) + 0.3 * np.sin(2 * np.pi * f * 1.5 * t)
    return amp * env * s


def music(total):
    bpm = 84
    beat = 60 / bpm
    prog = [("C", ["C", "E", "G"]), ("A", ["A", "C", "E"]), ("F", ["F", "A", "C"]), ("G", ["G", "B", "D"])]
    out = np.zeros(int(total * SR) + SR * 4)
    t, bar = 0.0, 0
    pattern = [0, 1, 2, 3, 2, 1, 2, 1]       # arpeggio over 8 eighth-notes
    while t < total:
        root, tri = prog[bar % 4]
        p = pad(freq(root, 3), beat * 4, 0.10)
        i = int(t * SR); out[i:i + len(p)] += p
        for k, idx in enumerate(pattern):
            name = tri[idx] if idx < 3 else tri[0]
            octv = 5 if idx < 3 else 6
            b = bell(freq(name, octv), 1.6, 0.11 if k % 2 == 0 else 0.07)
            j = int((t + k * beat / 2) * SR); out[j:j + len(b)] += b
        t += beat * 4; bar += 1
    return out[:int(total * SR)]


def noise_band(n, lo, hi, seed):
    rng = np.random.default_rng(seed)
    sos = butter(4, [lo, hi], btype="band", fs=SR, output="sos")
    return sosfilt(sos, rng.standard_normal(n))


def thunder(seed):
    rng = np.random.default_rng(seed)
    n = int(3.0 * SR)
    brown = np.cumsum(rng.standard_normal(n)); brown -= np.convolve(brown, np.ones(2000) / 2000, "same")
    sos = butter(2, 260, btype="low", fs=SR, output="sos")
    s = sosfilt(sos, brown)
    t = np.arange(n) / SR
    env = np.minimum(1, t / 0.05) * np.exp(-t * 1.4) * (1 + 0.6 * np.sin(t * 9))
    s = s * env
    return s / (np.abs(s).max() + 1e-9)


# ----------------------------------------------------------------- main ----
async def main(story_path):
    story = json.load(open(story_path, encoding="utf-8"))
    name = os.path.splitext(os.path.basename(story_path))[0]
    out_dir = os.path.join("build", name); os.makedirs(os.path.join(out_dir, "voice"), exist_ok=True)
    fps = story["fps"]; chars = story["characters"]

    # 1) TTS for every line (in parallel)
    jobs = []
    for i, b in enumerate(story["beats"]):
        if b.get("speaker") and b.get("text"):
            c = chars[b["speaker"]]
            key = hashlib.md5((b["text"] + c["voice"] + c.get("rate", "") + c.get("pitch", "")).encode()).hexdigest()[:10]
            b["_voice"] = os.path.join(out_dir, "voice", f"{key}.mp3")
            jobs.append(tts(b["text"], c["voice"], c.get("rate", "+0%"), c.get("pitch", "+0Hz"), b["_voice"]))
    print(f"TTS: {len(jobs)} lines ...")
    await asyncio.gather(*jobs)

    # 2) timeline
    t = 0.0
    beats, clips, storm_spans, thunders = [], [], [], []
    for i, b in enumerate(story["beats"]):
        nb = {k: v for k, v in b.items() if not k.startswith("_")}
        if b.get("_voice"):
            sig = decode(b["_voice"])
            dur = len(sig) / SR
            nb["audioStart"] = round(t + LEAD, 3)
            nb["audioEnd"] = round(t + LEAD + dur, 3)
            nb["env"] = envelope(sig, fps)
            clips.append((t + LEAD, sig))
            length = LEAD + dur + TAIL
        else:
            length = b.get("duration", 2.0)
        nb["start"], nb["end"] = round(t, 3), round(t + length, 3)
        if story["scenes"][b["scene"]].get("variant") == "storm":
            storm_spans.append((t, t + length))
        if b.get("thunder"):
            thunders.append(round(t + 0.15, 3))
        beats.append(nb); t += length
    total = t
    print(f"Total length: {total:.1f}s")

    # 3) mix
    n = int(total * SR) + SR
    voice = np.zeros(n)
    for start, sig in clips:
        i = int(start * SR); voice[i:i + len(sig)] += sig
    # ducking curve
    act = np.convolve(np.abs(voice) > 0.01, np.ones(SR // 2) / (SR // 2), "same")
    duck = 1.0 - 0.55 * np.clip(act * 3, 0, 1)
    mus = np.zeros(n); m = music(total); mus[:len(m)] = m
    fade = np.minimum(1, np.arange(n) / (SR * 1.5)) * np.clip((total - np.arange(n) / SR) / 2.0, 0, 1)
    mix = voice * 1.0 + mus * 0.55 * duck * fade
    # storm music dip + rain
    for (a, b) in storm_spans:
        i, j = int(a * SR), int(b * SR)
        ramp = np.minimum(1, np.minimum(np.arange(j - i), np.arange(j - i)[::-1]) / (SR * 0.8))
        mix[i:j] += noise_band(j - i, 500, 5000, 7) * 0.10 * ramp
        mix[i:j] -= mus[i:j] * 0.55 * duck[i:j] * 0.5 * ramp
    for k, th in enumerate(thunders):
        s = thunder(k); i = int(th * SR); mix[i:i + len(s)] += s[:len(mix) - i] * 0.45
    mix = mix / max(1.0, np.abs(mix).max() / 0.95)

    wav = os.path.join(out_dir, "mix.wav")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-",
                    "-ac", "2", wav], input=mix.astype(np.float32).tobytes(), check=True)

    timeline = {"title": story["title"], "channel": story.get("channel", ""), "fps": fps,
                "width": story["width"], "height": story["height"], "total": round(total, 3),
                "characters": {k: v for k, v in chars.items()}, "scenes": story["scenes"],
                "beats": beats, "thunders": thunders}
    json.dump(timeline, open(os.path.join(out_dir, "timeline.json"), "w", encoding="utf-8"), ensure_ascii=False)
    print("Wrote", wav, "and timeline.json")


if __name__ == "__main__":
    asyncio.run(main(sys.argv[1] if len(sys.argv) > 1 else "stories/rupa.json"))
