# SPEC: Ushuru Desk film (storyline A, "The deadline and the P9's journey")

GOAL:    A Kenyan employee sees that the return deadline moved, and remembers that Ushuru Desk gets the return ready and fetches the employer's P9 with consent, without an AI model reading the figures.
OUTPUT:  HyperFrames, 1920 x 1080, 30 fps, H.264 MP4, plus .srt subtitles and a 1280 x 720 thumbnail.
TIME:    105.0 s x 30 = 3150 frames. Narration is the clock (no beat grid; cut on phrase ends).

## Narration placement (absolute seconds; files unchanged from `../narration/`)

| Line | File | Starts | Ends   | Phrase starts inside the line (s)    |
| ---- | ---- | ------ | ------ | ------------------------------------ |
| s1   | s1.wav | 4.00 | 18.69  | 0, 4.58 ("This year…"), 9.08 ("Ushuru Desk is…") |
| s2   | s2.wav | 19.20 | 36.05 | 0, 3.86 ("Its agents…"), 7.17 ("The P9s fill in…") |
| s3   | s3.wav | 36.50 | 47.92 | 0, 3.32 ("Tell the desk…"), 6.85 ("Fifteen percent…") |
| s4   | s4.wav | 48.40 | 60.78 | 0, 2.70 ("On his employer's…"), 8.57 ("He types it…") |
| s5   | s5.wav | 61.20 | 75.26 | 0, 4.01 ("The code and…"), 9.69 ("The employer's agent…") |
| s6   | s6.wav | 75.70 | 88.97 | 0, 3.73 ("Before anything…"), 9.06 ("It never logs in…") |
| s7   | s7.wav | 89.40 | 101.74 | 0, 5.10 ("Both sites pass…"), 8.49 ("Ushuru Desk."), 10.34 ("Built by Rytrix.") |

Cold open 0–4.0 s has no voice. End card holds 101.74–105.0.

## LOOK

- **Two worlds, one palette.**
  - **The studio** (3D, three.js): a seamless sweep in Ushuru green `#0b5d3b`, floor `#0a4f33` going to `#073826` at the horizon (radial, never a linear full-frame gradient). Key light warm `#fff1d6` from upper left at 45°, intensity 2.2; cool rim `#cfe8ff` from behind right, 1.2; contact shadows at opacity 0.55, blur radius 12 px. Depth of field: focus on the hero, background objects at f/2.8-equivalent blur, about 6 px. Film grain 2 % over the whole frame, vignette 6 %.
  - **The product** (real footage, flat): the site's own paper `#f6f4ee` and card `#ffffff`, inside a browser frame drawn in the site's tokens. The frame is a 14 px radius window, a 46 px toolbar `#ece9e0` with three dots `#dcd8cc` and the real URL in a pill (`ushuru-desk.vercel.app`, `mbuyu-hr.vercel.app`) in `--mono` 18 px `#3d4d45`. Window shadow: 0 30 px 80 px rgba(8,69,44,0.28). The window sits on the green sweep, never on a void.
- **Ink:** `#17251f` on paper, `#f6f4ee` on green. **Accent:** amber `#f2c14e`, one focus per shot (the number, the seal, the PASS). Red `#8f2a17` only for "to pay".
- **Type:** display "Palatino Linotype" (local font face, the site's own `--serif`) 700, titles at 96–110 px (9–10 % of frame height), tracking −1 %; body "Segoe UI" 600 at 34–40 px; figures "Cascadia Mono" / Consolas 600. Captions: Segoe UI 600 40 px, ink `#f6f4ee` on a `#08452c` band at 88 % opacity, 14 px radius, bottom 9 % of the frame, max 2 lines, 42 characters a line.
- **Callouts:** an amber 3 px rounded rectangle that draws on around the real UI element (stroke-dashoffset, 0.35 s `power3.out`), with a label pill (amber `#f2c14e`, ink `#17251f`, Segoe UI 700 28 px) on a 2 px leader line. Callouts track the element through camera moves (they live inside the camera wrapper).

## OBJECTS (3D, three.js, all built in code; no third-party models or marks)

- **Desk calendar:** a tear-off block 1.0 x 1.2 x 0.25 units on a ring binder; cream pages `#f6f4ee`, a green header band `#0b5d3b` with the month in Palatino caps, the day "30" at 60 % of the page height in Palatino 700, "2027" small below. The top page is a 32 x 32 segment plane that curls up and away (bend around the binder axis, then lift and fall out of frame), revealing the page beneath.
- **Laptop:** generic, unbranded: a 1.6 x 1.0 lid with 6 px bezels, a graphite body `#2b2f2c` with roughness 0.45, metalness 0.6, a dark keyboard well; its screen texture is a still of the real Ushuru Desk page from the footage.
- **Two site plinths:** upright slabs 1.4 x 0.9 x 0.08 standing on low plinths, each showing a still of its real page: left the employer's portal (Mbuyu Freight HR, fictional), right Ushuru Desk. Under each, the real hostname in monospace on the plinth face.
- **The AI model:** a third, plain slab set back and higher, a speech-bubble silhouette cut into it, labelled "AI model" in Segoe UI. It is lit evenly; it never glows.
- **The sealed P9:** a paper folder 0.5 x 0.35 with a green wax seal printed "private context". It travels on a lit tube path (CatmullRom, 0.012 radius, amber `#f2c14e` at roughness 0.6) that arcs between the plinths and passes below the AI model's slab, never into it.
- **The PAYE hub:** one plinth "kenya_paye" with three thin tube paths arriving from three small slabs (the two sites and the real example caller page, `mbuyu-hr.vercel.app/examples/paye-caller/`).

## MOTION

- Eases: arrival `expo.out`; camera `power2.inOut`; zoom-through and exits `power3.in`; callout draw `power3.out`. Springs only on the PASS stamp, damping 0.75.
- Durations: camera moves 0.5–0.9 s (15–27 frames); titles per word 4 frames apart (0.13 s), blur 6 → 0 px; exits 40–50 % of the entrance.
- Motion blur on: `data-motion-blur="on"` on the root.
- Footage push-ins: window → pane → control, scale 1 → 1.6 → 2.0, each push 0.55 s `power2.inOut`, then hold while the UI acts.

## SHOTS

| # | Frames (s) | Hero move | What the viewer reads | Sound | Hand-off |
| - | ---------- | --------- | --------------------- | ----- | -------- |
| 1 | 0–4.0 | JUNE page curls and tears off the desk calendar (1.0–2.2 s); camera dollies 8 % in | "30 APRIL" on the page, then a quiet line "File your 2026 return" (2.6 s, Segoe UI 40 px) | room tone, paper rip at 1.1 s, low hit at 2.2 s, bed enters | camera holds on the date |
| 2 | 4.0–13.0 | slow arc (12°) round the calendar while s1 speaks; at 11.0 s (on "thirtieth of April") a second page flutters, the date stays | the date, and the line "Two months earlier" lands per word at 8.6 s | bed | camera tracks right to the laptop |
| 3 | 13.0–18.7 | dolly to the laptop (0.9 s), push through the screen (0.6 s, `power3.in`) | "Ushuru Desk" lands per word on its name at 13.1 s, Palatino 110 px, in the studio | whoosh at the push-through | match cut: the screen fills the frame and becomes the flat footage at the same framing |
| 4 | 18.7–36.3 | footage s2 (Brian): window → chat pane (typing) → P9 table → finding; punch-in on "KES 90,851" at 30.5 s | callouts: "2 P9s" on the table, "Personal relief × 2" on the finding; the number carried out of the UI to 160 px at 33.0 s, held to 35.8 s | key ticks on typing, pop on the number | the number shrinks back into the UI, whip right |
| 5 | 36.3–48.2 | footage s3 (Wanjiru): punch-in on her reliefs; colour flood amber → green on the balance when nil becomes a refund (44.0 s) | callout "Insurance relief 15 %", the real refund figure | pop on the flood | iris from the "Import from your employer" box |
| 6 | 48.2–61.0 | footage s4: the employer's portal in its own slate world (`#1b3a5b` sweep), "Make code" click, the code chip carried across to Ushuru's share-code box (carry across, 0.6 s) | the real code, the line "Typed on the page, never in the chat" | click, key ticks | the consent card rises |
| 7 | 61.0–75.5 | footage: consent card push-in (61.0–64.0), Allow click; cut to the studio: the sealed P9 travels the arc from the employer's plinth to Ushuru's, passing under the AI model (64.6–71.5); back into footage, the P9 fills in (71.5–75.5) | "may use up to 15,000 of your AI tokens" circled; "private context" on the seal; "AI model: never reads it" under the slab | click, riser into the arrival at 71.0, impact | match cut from the plinth's screen into the footage |
| 8 | 75.5–89.2 | footage s6: iTax map rows, then the finalise dialog; punch-in on "Make it final" | callouts on 3 real rows (F, M, T); kinetic line "No iTax login. No password." at 84.8 s | clicks | the camera pulls back out of the window into the studio |
| 9 | 89.2–97.7 | studio: the Ushuru Desk hub slab, the two caller slabs and an open "any site" slot, paths draw and pulses run (89.2–94.0); the camera makes room and a terminal panel prints the real checker lines from evidence/conformance-ushuru-desk.txt, each PASS stamped as it prints (94.0–97.5) | "kenya_paye", "Any site can call it", the hostnames, 27 PASS lines and one INFO (P2, no key set), "Result: PASS" for ushuru-desk and mbuyu-hr | soft ticks per line, a stamp on each Result | the end card fades up over the studio |
| 10 | 97.7–105.0 | the Ushuru Desk mark (the site's own `favicon.svg`) stamps in on "Ushuru Desk." (97.89 s in the voice), the wordmark lands letter by letter, the URL, then a rule draws and "Built by Rytrix" lands on 99.74 s | "Ushuru Desk", "ushuru-desk.vercel.app", "Built by Rytrix", "rytrix.co.ke" | stamp, then the music resolves | end |

## BANNED

The spec.md defaults, plus: a dark or black void (the green sweep has a floor and a horizon), glow, bloom, lens flares, particles; product UI tilted in 3D for reading (3D shows the device; the UI is read flat); any invented screen, number or result; KRA, iTax, Safaricom or M-Pesa marks; the logo before the end card; captions that repeat the title on screen at the same time (titles sit above the caption band, and captions drop for 1.5 s while a title lands); the same whoosh twice in a row.

## QA

Contact sheet every 2.5 s. Must show: 0.5 s (calendar in light, JUNE page), 2.5 s (30 APRIL), 13.5 s (laptop with the real site, title), 33.5 s (KES 90,851 big), 44.5 s (refund flood), 55.0 s (two worlds, code carried), 62.5 s (consent card, 15,000 circled), 68.0 s (the P9 on its arc under the AI model), 74.0 s (P9 imported), 85.0 s (finalise dialog), 97.0 s (PASS), 103.5 s (end card). Every frame must work as a poster.

## Build notes (22 Dec)

- Scenes written: open, brian, wanjiru, sharecode, consent, flight, import, itax, network, endcard, captions. `npx hyperframes lint`: 0 errors, 0 warnings.
- Footage in `assets/footage/` is still the OLD 1280x720 recording (placeholders). Re-record Wed 23 Dec 09:30+ at 1600x900 CSS px, then re-time every `data-media-start`, callout rect and camera rect against the new takes. `assets/stills/itax-dialog.jpg` and `paye-caller.jpg` are placeholders too (the caller still is a copy of the Mbuyu portal).
- Captions: `py -3 tools/make_captions.py captions.json` writes `compositions/captions.html` and `out/ushuru-desk-film.srt` from the narration WAVs and their scripts (pause-aligned, no transcription model needed). Re-run after any change to narration placement.
- Sound effects: 49 cues, all synthesised locally by `py -3.12 tools/make_sfx.py assets/sfx` (seeded, no downloads; spectrograms checked, no end clicks). `sfx-cues.json` lists them in absolute seconds; `py -3.12 tools/place_sfx.py sfx-cues.json` writes the block between the SFX markers in `index.html`, one lane free at a time, no take twice in a row. Re-run it after any re-timing.
- Music bed: not placed yet. Waiting on Ryan: two CC0 tracks (needs his yes to download) or a locally made bed by Wed 12:00. Duck it under the voice.
- YouTube title, description and chapters: `YOUTUBE.md` (music credit still a placeholder).

