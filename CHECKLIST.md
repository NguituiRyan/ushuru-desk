# What only Ryan can do, with dates

All times are Nairobi (EAT). **Hard deadline: Mon 11 Jan 2027, 19:00.** Our target is to be ready by **Thu 7 Jan**, because United Hacks runs 8–10 Jan.

| # | Do this | By | Why only you |
|---|---|---|---|
| 1 | **Register on Devpost** for the Open Agentic Web Challenge (https://cognizant-agenticweb.devpost.com/) from your personal account, as an individual, and accept its rules. *In hand: the coordinator session is doing this with you in the browser (21 Dec).* | Tue 29 Dec | Accepting terms and creating accounts needs you. |
| 2 | ~~Choose how you enter~~ **Decided 21 Dec:** you enter alone, as an individual. Add no teammates on Devpost, and do not enter as Rytrix. | done | — |
| 3 | ~~Decide the video voice~~ **Decided 21 Dec:** always the local Kokoro voice (`af_heart`), reading your own script. The current video stays as it is. (For the record: the rules say the video "should include the Entrant explaining", and the office-hour FAQs allow voice-over tools.) | done | — |
| 4 | **Watch the draft video** (`video/out/ushuru-desk-demo.mp4`) and say what to change. | Sat 2 Jan | Taste and accuracy. |
| 5 | **Upload the video to YouTube** as Public or Unlisted (not Private), under 2 minutes, and put the link in `SUBMISSION.md`. | Mon 4 Jan | Your YouTube account. |
| 6 | **Strongly recommended:** paste a **low-limit model key** so the agents can be tested on a real small model, as judges will use them. A free OpenRouter key (no card, free models only) costs nothing; an Otari key also lets the check's real-model step (P2) run. It goes in `.env` only, never in git. Any spend needs your OK. So far every flow has been tested only with the scripted demo model. | **Sun 27 Dec** (leaves time to fix what a real model trips on) | Your account and money. |
| 7 | *Optional:* add the CNAME **`ushuru` → `cname.vercel-dns.com`** at HostAfrica, so we can serve `ushuru.rytrix.co.ke`. If we switch the submitted URL, the partner link and the bridge's allowed origins get updated first (already prepared for this address). | Sun 3 Jan | DNS is at your registrar. |
| 8 | ~~Push the repo to GitHub~~ **Done 21 Dec:** public at https://github.com/NguituiRyan/ushuru-desk. Every commit carries only the noreply address, checked. *Optional:* pick a licence for your code. With no licence file, others may read it but not reuse it; the vendored runtime keeps its Apache-2.0 licence. | done | — |
| 9 | **Fill in the Devpost form** from `SUBMISSION.md` (final: every field in form order, plus the thumbnail and six captioned images in `video/shots/`). Then **submit**. The coordinator session submits centrally with you. | **Thu 7 Jan** (no later than Mon 11 Jan, 19:00) | Submitting needs your yes. |
| 10 | *Optional:* open a PR adding the site to the community list `docs/agentic_websites.md` in the challenge repo. | Fri 8 Jan | Posts publicly under your GitHub. |
| 11 | **Keep both sites live**, unchanged in substance, until at least **Tue 19 Jan, 04:00** (end of judging). Don't delete the Vercel projects `ushuru-desk` and `mbuyu-hr`. | 19 Jan | Your Vercel account. |
| 12 | If you win: sign the affidavit and the W-8BEN in your own name, within the deadline Devpost gives. The prize goes to you as an individual. | late Jan | Legal. |

## Already done (no action needed)

- Rules verified, and Kenya is eligible (see `FACTS.md`).
- Entrant: Ryan alone, as an individual (rules §3 allow solo entries).
- Video voice: the local Kokoro voice, as made. No re-recording.
- Public repo: https://github.com/NguituiRyan/ushuru-desk (21 Dec). No secrets, and no personal email, in any file or commit.
- Both sites are deployed on Vercel's free plan, and both **pass** the official Stage 1 check (`evidence/`). On Ushuru Desk every check P1 to P6 passes; only P2, the real-model request, is skipped for want of a key. A run in the judges' batch mode, from a Devpost-style CSV, also passes (`evidence/judge-batch/`).
- The P9 import between the live sites is tested end to end.
- The employer is plainly fictional: Mbuyu Freight is labelled on every page and is not a name a real Kenyan firm trades under (checked 21 Dec).
- The README carries judge steps. `SUBMISSION.md` holds the final answer for every form field, with a thumbnail (`video/shots/0-thumbnail.png`).
- Rules checked 21 Dec: you may enter more than one project if each is substantially different, and each project can win at most one prize.
