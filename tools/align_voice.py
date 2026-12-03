#!/usr/bin/env python3
"""
Voiceover alignment tool (AGENTS.md spec).

  python3 tools/align_voice.py stories/<name>.json inputs/<name>/voice.mp3

Outputs build/<name>/:
  mix.wav       - original voiceover (untouched timing) + ducked procedural music + optional storm SFX
  timeline.json - beat timings + per-frame lip-sync envelope (same format as build_audio.py)

Supports two modes for beat timing:
  1. Explicit timestamps in beat ("audioStart" & "audioEnd" already set in story JSON):
     uses those exact timestamps directly!
  2. Automatic silence detection:
     splits voiceover by RMS silence gate and maps segments to spoken beats in order,
     merging shortest gaps or splitting longest segments if counts differ.
"""
import json, os, subprocess, sys
import numpy as np
from build_audio import SR, decode, envelope, music, noise_band, thunder


def detect_segments(sig, thresh_db=-34.0, min_sil=0.55, min_seg=0.35):
    win = int(0.05 * SR)
    n = len(sig) // win
    rms = np.sqrt(np.array([np.mean(sig[i * win:(i + 1) * win] ** 2) for i in range(n)]) + 1e-12)
    db = 20.0 * np.log10(rms + 1e-12)
    silent = db < thresh_db
    segs = []
    in_sp, s0, sil_len = False, 0.0, 0.0
    for i, is_s in enumerate(silent):
        t = i * 0.05
        if not is_s:
            if not in_sp:
                in_sp, s0 = True, t
            sil_len = 0.0
        else:
            if in_sp:
                sil_len += 0.05
                if sil_len >= min_sil:
                    segs.append([s0, t - sil_len])
                    in_sp = False
    if in_sp:
        segs.append([s0, len(sig) / SR])
    return [s for s in segs if s[1] - s[0] >= min_seg]


def match_segment_count(segs, target, sig):
    segs = [list(s) for s in segs]
    # Merge shortest gaps if too many
    while len(segs) > target and len(segs) > 1:
        gaps = [segs[i + 1][0] - segs[i][1] for i in range(len(segs) - 1)]
        idx = int(np.argmin(gaps))
        segs[idx][1] = segs[idx + 1][1]
        segs.pop(idx + 1)
    # Split longest segments at lowest-energy interior point if too few
    while len(segs) < target:
        lens = [b - a for a, b in segs]
        idx = int(np.argmax(lens))
        a, b = segs[idx]
        # search middle 60% for quietest 0.1s window
        lo, hi = a + 0.2 * (b - a), b - 0.2 * (b - a)
        step = 0.05
        best_t, best_e = (a + b) / 2, float("inf")
        t = lo
        while t < hi:
            i0, i1 = int(t * SR), int((t + 0.1) * SR)
            e = float(np.mean(sig[i0:i1] ** 2)) if i1 > i0 else 1.0
            if e < best_e:
                best_e, best_t = e, t + 0.05
            t += step
        segs[idx:idx + 1] = [[a, best_t], [best_t, b]]
    return segs


def main():
    if len(sys.argv) < 3:
        print("Usage: python3 tools/align_voice.py stories/<name>.json inputs/<name>/voice.mp3")
        sys.exit(1)
    story_path, voice_path = sys.argv[1], sys.argv[2]
    story = json.load(open(story_path, encoding="utf-8"))
    name = os.path.splitext(os.path.basename(story_path))[0]
    out_dir = os.path.join("build", name)
    os.makedirs(out_dir, exist_ok=True)
    fps = story["fps"]
    chars = story["characters"]

    sig = decode(voice_path)
    voice_dur = len(sig) / SR
    print(f"Loaded voiceover: {voice_path} ({voice_dur:.2f}s)")

    # Check if beats already carry explicit audioStart/audioEnd
    raw_beats = story["beats"]
    spoken_indices = [i for i, b in enumerate(raw_beats) if b.get("speaker") and b.get("text")]
    has_explicit = all("audioStart" in raw_beats[i] and "audioEnd" in raw_beats[i] for i in spoken_indices)

    if not has_explicit:
        segs = detect_segments(sig)
        if len(segs) != len(spoken_indices):
            print(f"Warning: detected {len(segs)} speech segments vs {len(spoken_indices)} spoken beats; adjusting...")
            segs = match_segment_count(segs, len(spoken_indices), sig)
        for beat_idx, (a, b_end) in zip(spoken_indices, segs):
            raw_beats[beat_idx]["audioStart"] = round(a, 3)
            raw_beats[beat_idx]["audioEnd"] = round(b_end, 3)

    # Check if there is a leading silent title beat (offsets voiceover if duration > 0 before first speech)
    voice_offset = 0.0
    if raw_beats and not raw_beats[0].get("speaker") and raw_beats[0].get("title"):
        # If first spoken beat starts near 0.0, shift voiceover after title card!
        first_sp = raw_beats[spoken_indices[0]]["audioStart"] if spoken_indices else 0.0
        title_dur = raw_beats[0].get("duration", 3.0)
        if first_sp < title_dur:
            voice_offset = round(title_dur, 3)

    beats = []
    storm_spans, thunders = [], []
    # Build contiguous beat timeline following the voiceover (plus optional title/ending cards)
    for i, b in enumerate(raw_beats):
        nb = {k: v for k, v in b.items() if not k.startswith("_")}
        if b.get("speaker") and b.get("text"):
            a0 = b["audioStart"]
            a1 = b["audioEnd"]
            i0 = max(0, int(a0 * SR))
            i1 = min(len(sig), int(a1 * SR))
            nb["audioStart"] = round(a0 + voice_offset, 3)
            nb["audioEnd"] = round(a1 + voice_offset, 3)
            nb["env"] = envelope(sig[i0:i1], fps) if i1 > i0 else [0.0]
            nb["start"] = round(b.get("start", max(0.0, a0 - 0.15)) + voice_offset, 3)
            nb["end"] = round(b.get("end", a1 + 0.25) + voice_offset, 3)
        else:
            dur = b.get("duration", 2.5)
            if i == 0:
                nb["start"] = 0.0
                nb["end"] = round(dur, 3)
            else:
                prev_end = beats[-1]["end"]
                nb["start"] = round(prev_end, 3)
                nb["end"] = round(prev_end + dur, 3)
        beats.append(nb)

    # Ensure beat start/end are contiguous with no gaps or overlaps
    for i in range(len(beats) - 1):
        if beats[i].get("speaker") and beats[i + 1].get("speaker"):
            mid = round((beats[i]["audioEnd"] + beats[i + 1]["audioStart"]) / 2.0, 3)
            beats[i]["end"] = mid
            beats[i + 1]["start"] = mid
        elif beats[i].get("title") and beats[i + 1].get("speaker"):
            beats[i]["end"] = beats[i + 1]["start"] = voice_offset
        elif beats[i].get("speaker") and beats[i + 1].get("ending"):
            beats[i]["end"] = round(voice_dur + voice_offset + 0.5, 3)
            beats[i + 1]["start"] = beats[i]["end"]
            beats[i + 1]["end"] = round(beats[i + 1]["start"] + raw_beats[i + 1].get("duration", 3.5), 3)

    total = max(beats[-1]["end"], voice_dur + voice_offset + 0.5)
    for nb in beats:
        if story["scenes"][nb["scene"]].get("variant") == "storm":
            storm_spans.append((nb["start"], nb["end"]))
        if nb.get("thunder"):
            thunders.append(round(nb["start"] + 0.15, 3))

    # Print alignment summary (first 10 and last 5)
    print(f"Aligned {len(beats)} beats, total={total:.2f}s (voice_offset={voice_offset:.2f}s)")
    for i, nb in enumerate(beats[:6] + beats[-4:]):
        txt = (nb.get("text") or "[silent]")[:42]
        print(f"  beat {nb['start']:6.2f}-{nb['end']:6.2f}s  {nb.get('scene'):15s}  {txt}")

    # Mix: untouched voiceover at voice_offset + subtle atmospheric background music ducked under speech
    n = int(total * SR) + SR
    voice_track = np.zeros(n, dtype=np.float64)
    off = int(voice_offset * SR)
    voice_track[off:off + len(sig)] = sig

    # Fast O(N) moving average for speech ducking (500ms window)
    w = SR // 2
    cs = np.cumsum(np.pad((np.abs(voice_track) > 0.012).astype(np.float64), (w // 2, w - w // 2), mode="edge"))
    act = (cs[w:] - cs[:-w]) / w
    duck = 1.0 - 0.72 * np.clip(act * 3.0, 0, 1)
    mus = np.zeros(n, dtype=np.float64)
    m = music(total)
    mus[:len(m)] = m
    t_arr = np.arange(n) / SR
    fade = np.minimum(1.0, t_arr / 2.0) * np.clip((total - t_arr) / 2.5, 0, 1)
    # Keep music gentle for a contemplative story
    mix = voice_track * 1.0 + mus * 0.28 * duck * fade

    for (a, b_end) in storm_spans:
        i, j = int(a * SR), min(n, int(b_end * SR))
        if j > i:
            ramp = np.minimum(1, np.minimum(np.arange(j - i), np.arange(j - i)[::-1]) / (SR * 0.8))
            mix[i:j] += noise_band(j - i, 500, 5000, 7) * 0.08 * ramp
    for k, th in enumerate(thunders):
        s = thunder(k)
        i = int(th * SR)
        if i < n:
            mix[i:i + len(s)] += s[:n - i] * 0.35

    mix = mix / max(1.0, np.abs(mix).max() / 0.95)
    wav = os.path.join(out_dir, "mix.wav")
    subprocess.run(
        ["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", "-ac", "2", wav],
        input=mix.astype(np.float32).tobytes(),
        check=True,
    )

    timeline = {
        "title": story["title"],
        "channel": story.get("channel", ""),
        "fps": fps,
        "width": story["width"],
        "height": story["height"],
        "total": round(total, 3),
        "characters": {k: v for k, v in chars.items()},
        "scenes": story["scenes"],
        "beats": beats,
        "thunders": thunders,
    }
    json.dump(timeline, open(os.path.join(out_dir, "timeline.json"), "w", encoding="utf-8"), ensure_ascii=False)
    print(f"Wrote {wav} and build/{name}/timeline.json")


if __name__ == "__main__":
    main()
