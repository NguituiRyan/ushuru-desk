# What only Ryan can do, with dates

All times are Nairobi (EAT). **Submitted 21 Dec 2026:** https://devpost.com/software/ushuru-desk. The entry can still be edited until the **hard deadline, Mon 11 Jan 2027, 19:00**; any change after real-model testing goes into the Devpost entry before then.

| # | Do this | By | Why only you |
|---|---|---|---|
| 1 | ~~Register on Devpost~~ **Done 21 Dec:** registered from your personal account, as an individual, with the coordinator session. | done | — |
| 2 | ~~Choose how you enter~~ **Decided 21 Dec:** you enter alone, as an individual. Add no teammates on Devpost, and do not enter as Rytrix. | done | — |
| 3 | ~~Decide the video voice~~ **Decided 21 Dec:** a Kenyan English voice (Microsoft's `en-KE-ChilembaNeural`, via edge-tts) reading your own script, at your request. The Kokoro `af_heart` cut is kept as a backup (`video/out/kokoro/`, Private on YouTube). (For the record: the rules say the video "should include the Entrant explaining", and the office-hour FAQs allow voice-over tools.) | done | — |
| 4 | *Optional:* **watch the submitted video** (https://youtu.be/fGe7KVwQxMY, 1:42) once more and say what to change. It can be swapped until the deadline. | Sat 2 Jan | Taste and accuracy. |
| 5 | ~~Upload the video to YouTube~~ **Done 21 Dec:** Public at https://youtu.be/fGe7KVwQxMY, under 2 minutes, captions burned in. | done | — |
| 6 | **Strongly recommended:** paste a **low-limit model key** so the agents can be tested on a real small model, as judges will use them. A free OpenRouter key (no card, free models only) costs nothing; an Otari key also lets the check's real-model step (P2) run. It goes in `.env` only, never in git. Any spend needs your OK. So far every flow has been tested only with the scripted demo model. | **Sun 27 Dec** (leaves time to fix what a real model trips on) | Your account and money. |
| 7 | *Optional:* add the CNAME **`ushuru` → `cname.vercel-dns.com`** at HostAfrica, so we can serve `ushuru.rytrix.co.ke`. If we switch the submitted URL, the partner link and the bridge's allowed origins get updated first (already prepared for this address). | Sun 3 Jan | DNS is at your registrar. |
| 8 | ~~Push the repo to GitHub~~ **Done 21 Dec:** public at https://github.com/NguituiRyan/ushuru-desk. Every commit carries only the noreply address, checked. *Optional:* pick a licence for your code. With no licence file, others may read it but not reuse it; the vendored runtime keeps its Apache-2.0 licence. | done | — |
| 9 | ~~Fill in the Devpost form and submit~~ **Done 21 Dec** by the coordinator session with you: https://devpost.com/software/ushuru-desk, every field from `SUBMISSION.md`. | done | — |
| 9a | *Recommended:* **put the Devpost gallery back in story order.** It saved as thumbnail, share code, consent card, Brian, finalise dialog, P9 imported, iTax map. The intended order (`SUBMISSION.md` §7) is thumbnail, Brian's tax to pay, share code, consent card, P9 imported, iTax map, finalise dialog. Drag to reorder on the entry's edit page. | Thu 7 Jan | Your Devpost account (the coordinator can do it with you). |
| 10 | *Optional:* open a PR adding the site to the community list `docs/agentic_websites.md` in the challenge repo. | Fri 8 Jan | Posts publicly under your GitHub. |
| 11 | **Keep both sites live**, unchanged in substance, until at least **Tue 19 Jan, 04:00** (end of judging). Don't delete the Vercel projects `ushuru-desk` and `mbuyu-hr`. | 19 Jan | Your Vercel account. |
| 12 | If you win: sign the affidavit and the W-8BEN in your own name, within the deadline Devpost gives. The prize goes to you as an individual. | late Jan | Legal. |

## Already done (no action needed)

- Rules verified, and Kenya is eligible (see `FACTS.md`).
- Entrant: Ryan alone, as an individual (rules §3 allow solo entries).
- Submitted on Devpost, 21 Dec: https://devpost.com/software/ushuru-desk. The Stage 1 claim there reads "P1 and P3 to P6 pass; P2 needs a key and runs with the judges' own", which matches the evidence.
- Video: Kenyan English voice (`en-KE-ChilembaNeural`), Public at https://youtu.be/fGe7KVwQxMY. The Kokoro cut is kept as a private backup.
- Public repo: https://github.com/NguituiRyan/ushuru-desk (21 Dec). No secrets, and no personal email, in any file or commit.
- Both sites are deployed on Vercel's free plan, and both **pass** the official Stage 1 check (`evidence/`). On Ushuru Desk P1 and P3 to P6 pass; P2, the real-model request, is skipped for want of a key. A run in the judges' batch mode, from a Devpost-style CSV, also passes (`evidence/judge-batch/`).
- The P9 import between the live sites is tested end to end.
- The employer is plainly fictional: Mbuyu Freight is labelled on every page and is not a name a real Kenyan firm trades under (checked 21 Dec).
- The README carries judge steps. `SUBMISSION.md` holds the final answer for every form field, with a thumbnail (`video/shots/0-thumbnail.png`).
- Rules checked 21 Dec: you may enter more than one project if each is substantially different, and each project can win at most one prize.
