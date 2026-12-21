"""Assemble the demo video from the recorded frames and the Kokoro narration.

Run after `node video/record.mjs` and the narration step in video/README.md:

    python video/assemble.py

Each scene's footage is fitted to its narration: sped up a little when it runs long, or
held on its last frame when it runs short. Captions are burned in, and also written as
an .srt file for YouTube. Output: video/out/ushuru-desk-demo.mp4 and .srt.
"""

import json
import re
import subprocess
from pathlib import Path

HERE = Path(__file__).resolve().parent
FRAMES = HERE / "out" / "frames"
NARRATION = HERE / "narration"
OUT = HERE / "out"
SCENES = ["s1", "s2", "s3", "s4", "s5", "s6", "s7"]
LEAD = 0.35
TAIL = 0.6
FPS = 30
MAX_SPEEDUP = 1.8


def duration(path):
    """Length of a media file in seconds, from ffprobe."""
    result = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(path)],
        check=True, capture_output=True, text=True,
    )
    return float(result.stdout.strip())


def frame_list(scene):
    """Write an ffmpeg concat list of the scene's frames, each with its own duration.

    :param scene: The scene name.
    :return: The list file and the footage length in seconds.
    """
    data = json.loads((FRAMES / scene / "frames.json").read_text())
    frames = data["frames"]
    lines = []
    for index, frame in enumerate(frames):
        following = frames[index + 1]["t"] if index + 1 < len(frames) else data["end"]
        lines.append(f"file '{(FRAMES / scene / frame['file']).as_posix()}'")
        lines.append(f"duration {max(following - frame['t'], 1 / FPS):.4f}")
    # The concat demuxer ignores the last duration unless the last file is repeated.
    lines.append(f"file '{(FRAMES / scene / frames[-1]['file']).as_posix()}'")
    listing = OUT / f"{scene}.frames.txt"
    listing.write_text("\n".join(lines) + "\n")
    return listing, data["end"] - frames[0]["t"]


def build_scene(scene):
    """Render one scene: footage fitted to the narration, with the narration under it.

    :param scene: The scene name.
    :return: The scene's file and its length in seconds.
    """
    listing, footage = frame_list(scene)
    speech = duration(NARRATION / f"{scene}.wav")
    target = speech + LEAD + TAIL
    speed = min(max(footage / target, 1.0), MAX_SPEEDUP)
    hold = max(target - footage / speed, 0) + 0.5
    video_filter = (
        f"setpts=PTS/{speed:.4f},fps={FPS},scale=1280:720:force_original_aspect_ratio=decrease,"
        f"pad=1280:720:(ow-iw)/2:(oh-ih)/2:color=0xf6f4ee,"
        f"tpad=stop_mode=clone:stop_duration={hold:.3f},format=yuv420p"
    )
    audio_filter = f"adelay={int(LEAD * 1000)}|{int(LEAD * 1000)},apad"
    output = OUT / f"{scene}.mp4"
    subprocess.run(
        [
            "ffmpeg", "-v", "error", "-y",
            "-f", "concat", "-safe", "0", "-i", str(listing),
            "-i", str(NARRATION / f"{scene}.wav"),
            "-filter:v", video_filter, "-filter:a", audio_filter,
            "-t", f"{target:.3f}", "-r", str(FPS),
            "-c:v", "libx264", "-preset", "medium", "-crf", "20",
            "-c:a", "aac", "-b:a", "160k", "-ar", "48000", "-ac", "2",
            str(output),
        ],
        check=True,
    )
    print(f"{scene}: footage {footage:.1f}s, speech {speech:.1f}s, speed x{speed:.2f}, scene {target:.1f}s")
    return output, target


def chunks(text, limit=84):
    """Split narration into caption-sized pieces at sentence ends, then commas."""
    pieces = []
    for sentence in re.split(r"(?<=[.!?:])\s+", text.strip()):
        while len(sentence) > limit:
            cut = sentence.rfind(", ", 0, limit)
            cut = cut + 1 if cut > 20 else sentence.rfind(" ", 0, limit)
            pieces.append(sentence[:cut].strip())
            sentence = sentence[cut:].strip()
        if sentence:
            pieces.append(sentence)
    return pieces


def stamp(seconds):
    """SRT time stamp."""
    millis = int(round(seconds * 1000))
    hours, millis = divmod(millis, 3_600_000)
    minutes, millis = divmod(millis, 60_000)
    secs, millis = divmod(millis, 1000)
    return f"{hours:02}:{minutes:02}:{secs:02},{millis:03}"


def captions(lengths):
    """Write the .srt: each scene's text spread over its speech, by character count."""
    entries = []
    start = 0.0
    for scene, length in zip(SCENES, lengths):
        text = (NARRATION / f"{scene}.txt").read_text(encoding="utf-8")
        speech = duration(NARRATION / f"{scene}.wav")
        pieces = chunks(text)
        total = sum(len(piece) for piece in pieces)
        at = start + LEAD
        for piece in pieces:
            span = speech * len(piece) / total
            entries.append((at, at + span - 0.05, piece))
            at += span
        start += length
    srt = OUT / "ushuru-desk-demo.srt"
    srt.write_text(
        "\n".join(f"{i}\n{stamp(a)} --> {stamp(b)}\n{t}\n" for i, (a, b, t) in enumerate(entries, 1)),
        encoding="utf-8",
    )
    return srt


def main():
    built = [build_scene(scene) for scene in SCENES]
    joined = OUT / "joined.txt"
    joined.write_text("".join(f"file '{path.as_posix()}'\n" for path, _ in built))
    srt = captions([length for _, length in built])
    style = "FontName=Segoe UI,FontSize=15,PrimaryColour=&H00FFFFFF,BackColour=&H90000000,BorderStyle=3,Outline=6,Shadow=0,MarginV=14"
    # ffmpeg's subtitles filter needs the colon in a Windows drive letter escaped.
    srt_arg = srt.as_posix().replace(":", "\\:")
    final = OUT / "ushuru-desk-demo.mp4"
    subprocess.run(
        [
            "ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", str(joined),
            "-vf", f"subtitles='{srt_arg}':force_style='{style}'",
            # YouTube plays speech at about -14 LUFS; Kokoro's raw output is quieter.
            "-af", "loudnorm=I=-15:TP=-1.5:LRA=11",
            "-c:v", "libx264", "-preset", "medium", "-crf", "20", "-c:a", "aac", "-b:a", "160k",
            "-movflags", "+faststart", str(final),
        ],
        check=True,
    )
    print(f"Wrote {final} ({duration(final):.1f}s) and {srt}")


if __name__ == "__main__":
    main()
