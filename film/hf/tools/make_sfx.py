"""Sound effects for the films, synthesised locally (no downloads, no samples).

Every effect is filtered noise and simple tones with seeded randomness, so a
re-run writes the same files. A short synthetic room is mixed in so the
effects sit in one space. Writes 48 kHz mono 16-bit WAVs.

    py -3.12 tools/make_sfx.py assets/sfx
"""

import sys
from pathlib import Path

import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, fftconvolve, sosfilt

SR = 48000


def t_axis(dur):
    return np.arange(int(dur * SR)) / SR


def noise(dur, seed):
    return np.random.default_rng(seed).standard_normal(int(dur * SR))


def band(x, lo, hi, order=4):
    return sosfilt(butter(order, [lo, hi], btype="band", fs=SR, output="sos"), x)


def low(x, hi, order=4):
    return sosfilt(butter(order, hi, btype="low", fs=SR, output="sos"), x)


def high(x, lo, order=2):
    return sosfilt(butter(order, lo, btype="high", fs=SR, output="sos"), x)


def ramp_env(n, attack, release):
    e = np.ones(n)
    a = max(1, int(attack * SR))
    r = max(1, int(release * SR))
    e[:a] = np.sin(np.linspace(0, np.pi / 2, a)) ** 2
    e[-r:] *= np.cos(np.linspace(0, np.pi / 2, r)) ** 2
    return e


def grains(n, rate, jitter, seed, width=0.004):
    """An amplitude texture: soft bumps at an irregular rate (a pen's tooth on paper)."""
    rng = np.random.default_rng(seed)
    g = np.zeros(n)
    t = 0.0
    while t < n / SR:
        i = int(t * SR)
        if i < n:
            g[i] = 0.5 + rng.random()
        t += (1 / rate) * (1 + jitter * (rng.random() - 0.5))
    w = int(width * SR)
    return fftconvolve(g, np.hanning(w), mode="same")


def tvband(x, centers, q=1.6, blocks=40):
    """A bandpass whose centre moves through `centers` (Hz): overlapping blocks, each its own filter."""
    n = len(x)
    hop = n // blocks
    win = np.hanning(hop * 2)
    out = np.zeros(n + hop * 2)
    cs = np.interp(np.linspace(0, 1, blocks + 1), np.linspace(0, 1, len(centers)), centers)
    for b in range(blocks + 1):
        c = cs[b]
        lo, hi = c / q, min(c * q, SR / 2 - 100)
        y = band(x, lo, hi, 2)
        s = max(0, b * hop - hop)
        seg = y[s:s + hop * 2]
        out[s:s + len(seg)] += seg * win[:len(seg)]
    return out[:n]


ROOM = None


def room(x, wet=0.12):
    global ROOM
    if ROOM is None:
        tt = t_axis(0.45)
        ROOM = low(noise(0.45, 99) * np.exp(-tt / 0.09), 5000)
        ROOM /= np.sqrt(np.sum(ROOM ** 2))
    wet_sig = fftconvolve(x, ROOM)
    dry = np.concatenate([x, np.zeros(len(wet_sig) - len(x))])
    return dry + wet * wet_sig


def finish(x, peak_db):
    f0 = min(len(x) // 4, int(0.04 * SR))
    x = x.copy()
    x[-f0:] *= np.cos(np.linspace(0, np.pi / 2, f0)) ** 2  # no click where the dry sound stops
    x = room(x)
    x = x - np.mean(x)
    # trim the silent tail, keep a short fade
    thresh = np.max(np.abs(x)) * 10 ** (-60 / 20)
    idx = np.nonzero(np.abs(x) > thresh)[0]
    x = x[: (idx[-1] + 1 if len(idx) else len(x))]
    f = min(len(x), int(0.01 * SR))
    x[-f:] *= np.linspace(1, 0, f)
    return x / np.max(np.abs(x)) * 10 ** (peak_db / 20)


# ---- the effects --------------------------------------------------------------

def pen_scratch(seed, dur=0.38):
    n = int(dur * SR)
    body = band(noise(dur, seed), 1800, 6500)
    paper = band(noise(dur, seed + 1), 300, 900) * 0.22
    tex = 0.35 + 0.65 * grains(n, 58, 0.7, seed + 2) / 1.5
    return finish((body + paper) * tex * ramp_env(n, 0.015, 0.07), -11)


def highlighter(seed, dur=0.5):
    n = int(dur * SR)
    x = band(noise(dur, seed), 700, 2600) * (0.55 + 0.45 * grains(n, 32, 0.5, seed + 3, 0.008) / 1.5)
    return finish(x * ramp_env(n, 0.04, 0.12), -14)


def paper_slide(seed, dur=0.9):
    n = int(dur * SR)
    x = high(low(noise(dur, seed), 2600), 160)
    x = tvband(x, [500, 1600, 900], q=2.2)
    tt = t_axis(dur)
    e = np.minimum(1, tt / 0.14) ** 1.5 * np.exp(-np.maximum(0, tt - 0.14) / 0.2)
    return finish(x * e, -12)


def stamp(seed):
    dur = 0.55
    tt = t_axis(dur)
    f = 52 + 75 * np.exp(-tt / 0.028)
    thump = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt / 0.1)
    click = band(noise(dur, seed), 1200, 5200) * np.exp(-tt / 0.006) * 0.7
    rubber = band(noise(dur, seed + 1), 280, 1100) * np.exp(-tt / 0.03) * 0.5
    return finish(thump + click + rubber, -5)


def key_tick(seed):
    dur = 0.05
    tt = t_axis(dur)
    rng = np.random.default_rng(seed)
    hiss = band(noise(dur, seed), 2400, 7500) * np.exp(-tt / 0.005)
    tone = np.sin(2 * np.pi * 1900 * (1 + 0.12 * (rng.random() - 0.5)) * tt) * np.exp(-tt / 0.004) * 0.4
    return finish(hiss + tone, -15)


def click(seed):
    dur = 0.08
    tt = t_axis(dur)
    down = band(noise(dur, seed), 1500, 6000) * np.exp(-tt / 0.004)
    up = np.roll(band(noise(dur, seed + 1), 2000, 7000) * np.exp(-tt / 0.003), int(0.032 * SR)) * 0.55
    up[: int(0.032 * SR)] = 0
    return finish(down + up, -12)


def whoosh(seed, dur=0.6, path=(300, 2600, 700)):
    n = int(dur * SR)
    x = tvband(noise(dur, seed), list(path), q=1.7)
    tt = np.linspace(0, 1, n)
    e = np.sin(np.pi * tt ** 0.8) ** 2
    return finish(x * e, -11)


def riser(seed, dur=1.6):
    n = int(dur * SR)
    tt = t_axis(dur)
    x = tvband(noise(dur, seed), [220, 700, 2200, 5200], q=1.5) * 0.8
    f = 180 * (800 / 180) ** (tt / dur)
    tone = np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.12
    e = (tt / dur) ** 2.2 * ramp_env(n, 0.001, 0.05)
    return finish((x + tone) * e, -10)


def impact(seed):
    dur = 1.4
    tt = t_axis(dur)
    f = 44 + 30 * np.exp(-tt / 0.05)
    boom = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt / 0.32)
    body = low(noise(dur, seed), 320) * np.exp(-tt / 0.08) * 0.8
    return finish(boom + body, -5)


def pop(seed):
    dur = 0.09
    tt = t_axis(dur)
    f = 620 + 360 * (tt / dur)
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt / 0.025)
    return finish(x, -15)


def tick_run(seed, count, gap):
    """A printer's run of key ticks, `count` of them `gap` seconds apart (matches a scene's print loop)."""
    one = [key_tick(seed + k) for k in range(5)]
    n = int((count * gap + 0.5) * SR)
    out = np.zeros(n)
    rng = np.random.default_rng(seed)
    for k in range(count):
        x = one[k % 5] * (0.75 + 0.25 * rng.random())
        i = int(k * gap * SR)
        out[i:i + len(x)] += x[: n - i]
    return out / np.max(np.abs(out)) * 10 ** (-13 / 20)


def main():
    out = Path(sys.argv[1])
    out.mkdir(parents=True, exist_ok=True)
    fx = {
        "pen-scratch-1": pen_scratch(11),
        "pen-scratch-2": pen_scratch(23, 0.34),
        "pen-scratch-3": pen_scratch(37, 0.42),
        "pen-long": pen_scratch(41, 1.1),
        "highlighter": highlighter(51),
        "paper-slide-1": paper_slide(61),
        "paper-slide-2": paper_slide(73, 0.8),
        "stamp-1": stamp(81),
        "stamp-2": stamp(93),
        "key-tick-1": key_tick(101),
        "key-tick-2": key_tick(103),
        "key-tick-3": key_tick(107),
        "click": click(111),
        "whoosh-1": whoosh(121),
        "whoosh-2": whoosh(131, 0.5, (500, 3200, 900)),
        "riser": riser(141),
        "impact": impact(151),
        "pop": pop(161),
        "tick-run-52": tick_run(171, 28, 0.052),
        "tick-run-55": tick_run(181, 28, 0.055),
    }
    for name, x in fx.items():
        wavfile.write(out / f"{name}.wav", SR, (np.clip(x, -1, 1) * 32767).astype(np.int16))
        rms = 20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-12)
        print(f"{name:15s} {len(x) / SR:5.2f} s  peak {20 * np.log10(np.max(np.abs(x))):6.1f} dBFS  rms {rms:6.1f} dBFS")


if __name__ == "__main__":
    main()
