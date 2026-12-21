# What only Ryan can do, with dates

All times are Nairobi (EAT). **Hard deadline: Mon 11 Jan 2027, 19:00.** Our target is to be ready by **Thu 7 Jan**, because United Hacks runs 8–10 Jan.

| # | Do this | By | Why only you |
|---|---|---|---|
| 1 | **Register on Devpost** for the Open Agentic Web Challenge (https://cognizant-agenticweb.devpost.com/) from your personal account, as an individual, and accept its rules. | Tue 29 Dec | Accepting terms and creating accounts needs you. |
| 2 | ~~Choose how you enter~~ **Decided 21 Dec:** you enter alone, as an individual. Add no teammates on Devpost, and do not enter as Rytrix. | done | — |
| 3 | **Decide the video voice.** The rules say the video "should include the Entrant explaining the Project". The overview page says "(not AI generated)". The office-hour FAQs (24 Nov, 17 Dec) say a voice-over tool or AI dubbing is fine, and the rules prevail. The draft uses the local Kokoro voice reading your own script. If you want zero risk, you could add a 5-second on-camera intro, your call. | Sat 2 Jan | It is your entry and your judgement. |
| 4 | **Watch the draft video** (`video/out/ushuru-desk-demo.mp4`) and say what to change. | Sat 2 Jan | Taste and accuracy. |
| 5 | **Upload the video to YouTube** as Public or Unlisted (not Private), under 2 minutes, and put the link in `SUBMISSION.md`. | Mon 4 Jan | Your YouTube account. |
| 6 | *Optional:* paste a **low-limit model key** (Otari, OpenAI or OpenRouter) so we can test with a real model and run the check's real-model step (`CONFORMANCE_OTARI_API_KEY`). It goes in `.env` only. Any spend needs your OK. | Sun 3 Jan | Your account and money. |
| 7 | *Optional:* add the CNAME **`ushuru` → `cname.vercel-dns.com`** at HostAfrica, so we can serve `ushuru.rytrix.co.ke`. If we switch the submitted URL, the partner link and the bridge's allowed origins get updated first (already prepared for this address). | Sun 3 Jan | DNS is at your registrar. |
| 8 | *Optional:* say yes to **pushing the repo to GitHub** (public), and pick a licence for your code. Not required by the rules, but judges like a repo link. | Mon 4 Jan | Publishing needs your yes. |
| 9 | **Fill in the Devpost form** from `SUBMISSION.md`: URL, description, video, screenshots and keywords. Then **submit**. | **Thu 7 Jan** (no later than Mon 11 Jan, 19:00) | Submitting needs your yes. |
| 10 | *Optional:* open a PR adding the site to the community list `docs/agentic_websites.md` in the challenge repo. | Fri 8 Jan | Posts publicly under your GitHub. |
| 11 | **Keep both sites live**, unchanged in substance, until at least **Tue 19 Jan, 04:00** (end of judging). Don't delete the Vercel projects `ushuru-desk` and `mbuyu-hr`. | 19 Jan | Your Vercel account. |
| 12 | If you win: sign the affidavit and the W-8BEN in your own name, within the deadline Devpost gives. The prize goes to you as an individual. | late Jan | Legal. |

## Already done (no action needed)

- Rules verified, and Kenya is eligible (see `FACTS.md`).
- Entrant: Ryan alone, as an individual (rules §3 allow solo entries).
- Both sites are deployed on Vercel's free plan, and both **pass** the official Stage 1 check (`evidence/`).
- The P9 import between the live sites is tested end to end.
- The employer is plainly fictional: Mbuyu Freight is labelled on every page and is not a name a real Kenyan firm trades under (checked 21 Dec).
- The README carries judge steps. The submission answers are drafted in `SUBMISSION.md`.
