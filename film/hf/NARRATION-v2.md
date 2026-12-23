# Ushuru Desk film: narration v2 (22 Dec, checklist added 23 Dec)

Voice: ON HOLD. Don't use the edge-tts recordings (`assets/audio/vo-s*.wav`, `../narration/`): Microsoft's terms give no right to use them in a prize entry. Ryan is choosing between the same Kenyan voice made on a paid Azure Speech resource and Kokoro.
- If he picks Kokoro, use a Kokoro voice other than `af_heart` (Karo Desk's film uses `af_heart`; the two entries must not sound alike). Make two short samples first, for Ryan to choose from.
- Once the voice is chosen, voice all seven lines in it (not only s2, s4 and s5), then re-time `SPEC.md` to the new lengths.

The current video (and its Kokoro cut) is not re-voiced: this film replaces it.

## Script checklist: every line must pass before voicing

1. **Brian's balance names both causes, with amounts.** KES 90,851 = KES 28,800 (personal relief given by both employers; it is allowed once a year) + KES 62,051 (each employer taxed his pay from the 10% band up, though his combined pay reaches higher bands). Never say relief alone explains it.
2. **"Share code", never "one-time".** The demo codes are fixed.
3. **The site's exact privacy wording.** The live pages say: "The code and your P9 travel between the two sites as private context, so no AI model sees them on the way and the code never reaches one. Once your figures are on this page, the assistant can read them like everything else on the page." Never say a model "never reads" the figures.

Check each line against the live site (ushuru-desk.vercel.app, fixed 23 Dec) and `sites/ushuru/js/tax-engine.js` before voicing.

| Line | v1 (published) | v2 |
|---|---|---|
| s1 | Every salaried Kenyan has to file a tax return for 2026… | unchanged |
| s2 | …and the finding explains why he owes about ninety-one thousand shillings: both employers gave him personal relief. | Ask the desk to load Brian, who had two jobs. Its agents call the page's own site actions. The P9s fill in, the page's tax engine does the maths, and the finding explains why he owes about ninety-one thousand shillings: twenty-eight thousand eight hundred because both employers gave him personal relief, and about sixty-two thousand because each taxed him from the lowest band. |
| s3 | Wanjiru paid for life insurance herself… | unchanged |
| s4 | …Brian makes a one-time share code. He types it on Ushuru Desk's page, never in the chat. | Now, agent to agent. On his employer's HR portal, a fictional demo company, Brian makes a share code. He types it on Ushuru Desk's page, never in the chat. |
| s5 | The desk asks before it contacts the employer's site. The code and the salary figures travel as private context, so no AI model ever reads them. The employer's agent shares the P9, and the page fills it in. | The desk asks before it contacts the employer's site. The employer's agent shares the P9, and the page fills it in. The code and the P9 travel between the two sites as private context, so no AI model sees them on the way, and the code never reaches one. Once the figures are on the page, the assistant can read them like everything else there. |
| s6 | Then the desk maps every figure to the iTax form… | unchanged |
| s7 | Ushuru Desk also publishes a public PAYE network… Both sites pass the challenge's conformance check… | unchanged (still true: the official checker passed all three live pages on 23 Dec). The PASS terminal stays in this film only; Karo's film drops it |

## Picture and text changes that go with v2

Each of these still carries the v1 wording and must change before the render:

1. `compositions/brian.html`, callout `brian-c4` "Personal relief given twice": name both parts, e.g. "Relief twice: KES 28,800" and "Lowest band twice: KES 62,051". Re-record the Brian finding from the fixed site, which now names both parts. `SPEC.md` row 4 ("Personal relief × 2") changes with it.
2. `compositions/sharecode.html`, callout `sharecode-c2` "One-time share code": change to "Share code". No callout may say "one-time".
3. `compositions/flight.html`, tags `flight-tag-private` "Code and salary figures: private context" and `flight-tag-model` "The AI model never reads them": change to "Code and P9: private context" and "No AI model sees them on the way". `SPEC.md` row 7 ("AI model: never reads it") changes with it. The sealed-P9 shot stays (it is Ushuru's alone).
4. `compositions/captions.html`: rebuild every caption from the new voice's timings (cues 11, 20 and 26 carry v1 words now).
5. `index.html`: the sfx comment at 53.8 s ("one-time share code") and every cue time re-timed to the new voice.
6. `SPEC.md` row 9: print the checker lines from the 23 Dec run (`agentic-web/evidence/stage1-2026-12-23/conformance-ushuru-desk.txt`) and recount the PASS lines.
7. `YOUTUBE.md`: chapter "0:18 Brian: two jobs, two personal reliefs" becomes "0:18 Brian: two jobs, and why he owes KES 90,851"; all chapter times re-timed.
