# Demo video

`out/ushuru-desk-demo.mp4` is 1280×720 and 102 seconds long, with captions burned in. `out/ushuru-desk-demo.srt` holds the same captions, for uploading to YouTube as a subtitle track. The footage is a real headless-Chrome recording of the live sites. The narration reads `narration/s1.txt` to `s7.txt`, the entrant's own script.

**The narration voice is being replaced (22 Dec 2026).** The first cut used Microsoft's `en-KE-ChilembaNeural` voice through edge-tts. Those recordings are withdrawn and removed from this repository, because they come with no right to use them in a prize entry. The new voice will be either the same Kenyan voice made on a paid Azure Speech resource, or the local Kokoro `af_heart` voice. Until it is chosen, `narration/` holds only the scripts.

Rebuild it from the repository root, in this order:

1. The narration: voice `narration/s1.txt` to `s7.txt` as 24 kHz mono WAVs, `narration/s1.wav` to `s7.wav`, in the chosen voice. For Kokoro (local, Python 3.12):

   ```bash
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

Rules check: the video is under 2 minutes, shows the real site running in a browser, and uses no third-party logos or music. The voice is a text-to-speech voice-over of the entrant's own script, which the office-hour FAQs allow. The rules also need the entrant to own every part of the entry or have permission for it, voice recordings included.
