# Demo video

`out/ushuru-desk-demo.mp4` is 1280×720, 98 seconds long, with captions burned in. `out/ushuru-desk-demo.srt` holds the same captions, to upload to YouTube as a subtitle track. The footage is a real headless-Chrome recording of the live sites. The narration is the local Kokoro voice `af_heart`, reading `narration/s1.txt` to `s7.txt`.

Rebuild it from the repository root, in this order:

1. The narration (Kokoro needs Python 3.12; point `HYPERFRAMES_PYTHON` at it):

   ```bash
   export HYPERFRAMES_PYTHON='<path to python 3.12>'
   for i in 1 2 3 4 5 6 7; do npx hyperframes tts --text-file video/narration/s$i.txt --voice af_heart -o video/narration/s$i.wav; done
   ```

2. The footage. This drives https://ushuru-desk.vercel.app and https://mbuyu-hr.vercel.app in headless Chrome:

   ```bash
   node video/record.mjs
   ```

3. The assembly. Each scene is fitted to its narration, then the captions are added:

   ```bash
   python video/assemble.py
   ```

`shots/` holds six stills from the recording, for the Devpost gallery. `endcard.html` is the closing card.

Rules check: the video is under 2 minutes, shows the real site running in a browser, and uses no third-party logos or music. The voice is a text-to-speech voice-over (local Kokoro, `af_heart`) of the entrant's own script, which the office-hour FAQs allow. This was decided on 21 Dec, so the voice stays.
