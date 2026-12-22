"""Captions for a narrated film: word times from the narration's own pauses.

Each narration line is a WAV with a .txt script. ffmpeg's silencedetect finds
the pauses; the words are spread over the speech between them by length, and
grouped into short caption groups that break at pauses and sentence ends.
Writes the captions sub-composition (designed, burned in) and an .srt.

    py -3 tools/make_captions.py captions.json
"""

import json
import re
import subprocess
import sys
from pathlib import Path


def silences(wav, noise="-35dB", dur=0.18):
    out = subprocess.run(
        ["ffmpeg", "-hide_banner", "-nostats", "-i", str(wav), "-af", f"silencedetect=noise={noise}:d={dur}", "-f", "null", "-"],
        capture_output=True, text=True,
    ).stderr
    starts = [float(x) for x in re.findall(r"silence_start: ([0-9.]+)", out)]
    ends = [float(x) for x in re.findall(r"silence_end: ([0-9.]+)", out)]
    h, m, sec = re.search(r"Duration: (\d+):(\d+):([0-9.]+)", out).groups()
    length = int(h) * 3600 + int(m) * 60 + float(sec)
    pairs = list(zip(starts, ends + [length] * (len(starts) - len(ends))))
    return pairs, length


def speech_segments(pairs, length):
    segs = []
    t = 0.0
    for s, e in pairs:
        if s > t + 0.05:
            segs.append((t, s))
        t = max(t, e)
    if length > t + 0.05:
        segs.append((t, length))
    return segs


def word_times(text, segs):
    """Each pause is matched to a word gap near its place in the script (gaps after
    punctuation preferred); inside each stretch of speech the words share time by length."""
    words = text.split()
    weights = [len(re.sub(r"[^\w]", "", w)) + 1.5 for w in words]
    total_w = sum(weights)
    total_t = sum(e - s for s, e in segs)
    cum = []
    acc = 0.0
    for wt in weights:
        acc += wt
        cum.append(acc / total_w)  # fraction of the script spoken after word i
    punct = set(i for i, w in enumerate(words[:-1]) if re.search(r"[,.:;?!]$", w))
    # Where each pause falls, as a fraction of the speaking time before it.
    fracs = []
    t_acc = 0.0
    for s, e in segs[:-1]:
        t_acc += e - s
        fracs.append(t_acc / total_t)
    # Best increasing match of pauses to word gaps: close in time, and a gap
    # after punctuation is preferred, but a breath mid-sentence is allowed.
    gaps = list(range(len(words) - 1))
    P, INF = len(fracs), float("inf")
    cost = lambda k, i: abs(cum[i] - fracs[k]) + (0.0 if i in punct else 0.08)
    best = [[INF] * len(gaps) for _ in range(P)]
    back = [[-1] * len(gaps) for _ in range(P)]
    for k in range(P):
        run_min, run_arg = INF, -1
        for i in gaps:
            if k == 0:
                best[k][i] = cost(k, i)
            else:
                if i - 1 >= 0 and best[k - 1][i - 1] < run_min:
                    run_min, run_arg = best[k - 1][i - 1], i - 1
                if run_arg >= 0:
                    best[k][i] = run_min + cost(k, i)
                    back[k][i] = run_arg
    cuts = []
    if P and gaps:
        i = min(gaps, key=lambda g: best[P - 1][g])
        for k in range(P - 1, -1, -1):
            cuts.append(i)
            i = back[k][i]
        cuts.reverse()
    bounds = [-1] + cuts + [len(words) - 1]
    out = []
    for k in range(len(bounds) - 1):
        s, e = segs[min(k, len(segs) - 1)]
        chunk = list(range(bounds[k] + 1, bounds[k + 1] + 1))
        w_sum = sum(weights[i] for i in chunk) or 1
        t = s
        for i in chunk:
            d = (e - s) * weights[i] / w_sum
            out.append({"text": words[i], "start": t, "end": t + d, "pause_after": i == chunk[-1]})
            t += d
    return out


def balanced(words, max_chars):
    text = " ".join(w["text"] for w in words)
    n = max(1, -(-len(text) // max_chars))
    if n == 1:
        return [words]
    target = len(text) / n
    out, cur, size = [], [], 0
    for w in words:
        if cur and size + len(w["text"]) / 2 > target and len(out) < n - 1:
            out.append(cur)
            cur, size = [], 0
        cur.append(w)
        size += len(w["text"]) + 1
    out.append(cur)
    return out


def groups_for(words, segs, max_chars=44):
    phrases, cur = [], []
    for w in words:
        cur.append(w)
        if w["pause_after"] or re.search(r"[.?!:;]$", w["text"]):
            phrases.append(cur)
            cur = []
    if cur:
        phrases.append(cur)
    groups = []
    for ph in phrases:
        groups.extend(balanced(ph, max_chars))
    return groups


def stamp(t):
    ms = int(round(t * 1000))
    return f"{ms // 3600000:02d}:{ms // 60000 % 60:02d}:{ms // 1000 % 60:02d},{ms % 1000:03d}"


def main():
    cfg_path = Path(sys.argv[1]).resolve()
    cfg = json.loads(cfg_path.read_text(encoding="utf-8"))
    base = cfg_path.parent
    all_groups = []
    for line in cfg["lines"]:
        wav = (base / cfg["narration_dir"] / f"{line['file']}.wav").resolve()
        text = (base / cfg["narration_dir"] / f"{line['file']}.txt").read_text(encoding="utf-8").strip()
        pairs, length = silences(wav)
        segs = speech_segments(pairs, length)
        words = word_times(text, segs)
        for g in groups_for(words, segs):
            all_groups.append({
                "text": " ".join(w["text"] for w in g),
                "start": round(line["start"] + g[0]["start"] - 0.05, 3),
                "end": round(line["start"] + g[-1]["end"] + 0.12, 3),
            })
    # no overlap: each group closes before the next opens
    for a, b in zip(all_groups, all_groups[1:]):
        if a["end"] > b["start"] - 0.02:
            a["end"] = round(b["start"] - 0.02, 3)

    # .srt: pairs of groups, for the YouTube subtitle track (nothing dropped)
    srt, i, n = [], 0, 1
    while i < len(all_groups):
        a = all_groups[i]
        b = all_groups[i + 1] if i + 1 < len(all_groups) else None
        if b and len(a["text"]) + len(b["text"]) < 80 and b["start"] - a["end"] < 0.4 and not re.search(r"[.?!]$", a["text"]):
            srt.append(f"{n}\n{stamp(a['start'])} --> {stamp(b['end'])}\n{a['text']} {b['text']}\n")
            i += 2
        else:
            srt.append(f"{n}\n{stamp(a['start'])} --> {stamp(a['end'])}\n{a['text']}\n")
            i += 1
        n += 1
    (base / cfg["out_srt"]).parent.mkdir(parents=True, exist_ok=True)
    (base / cfg["out_srt"]).write_text("\n".join(srt), encoding="utf-8")

    # burned-in groups: dropped while an on-screen title says the same words
    def dropped(g):
        mid = (g["start"] + g["end"]) / 2
        return any(a <= mid < b for a, b in cfg.get("drops", []))

    shown = [g for g in all_groups if not dropped(g)]
    st = cfg["style"]
    items = "\n".join(
        f'    <div class="cap" id="cap-{k}"><span class="band">{g["text"].replace("&", "&amp;").replace("<", "&lt;")}</span></div>'
        for k, g in enumerate(shown)
    )
    times = json.dumps([[g["start"], g["end"]] for g in shown])
    html = f"""<template>
  <style>
    #root {{ position: absolute; inset: 0; pointer-events: none; }}
    .cap {{ position: absolute; left: 0; width: 1920px; bottom: {st['bottom']}px; text-align: center; opacity: 0; visibility: hidden; }}
    .cap .band {{
      display: inline-block; max-width: 1500px; padding: 12px 26px 14px; border-radius: 14px;
      background: {st['band']}; color: {st['ink']}; font: 600 {st['size']}px/1.25 {st['font']};
      {st.get('extra', '')}
    }}
  </style>
  <div id="root" data-composition-id="captions" data-start="0" data-duration="{cfg['duration']}" data-width="1920" data-height="1080">
{items}
  </div>
  <script>
    (function () {{
      // Generated by tools/make_captions.py from the narration; edit captions.json, not this file.
      const T = {times};
      const tl = gsap.timeline({{ paused: true }});
      T.forEach(([a, b], i) => {{
        const el = document.getElementById("cap-" + i);
        tl.set(el, {{ visibility: "visible" }}, a);
        tl.fromTo(el, {{ opacity: 0 }}, {{ opacity: 1, duration: 0.12, ease: "power2.out" }}, a);
        tl.to(el, {{ opacity: 0, duration: 0.1, ease: "power2.in" }}, b - 0.1);
        tl.set(el, {{ opacity: 0, visibility: "hidden" }}, b);
      }});
      window.__timelines["captions"] = tl;
    }})();
  </script>
</template>
"""
    (base / cfg["out_html"]).write_text(html, encoding="utf-8")
    print(f"{len(all_groups)} groups, {len(shown)} burned in, srt {len(srt)} cues")


if __name__ == "__main__":
    main()
