# Open Agentic Web Challenge — verified facts

Checked 21 Dec 2026 from the official pages. Nairobi time is EAT (UTC+3). Pacific time in
Nov–Jan is PST (UTC-8), so 08:00 PT = 16:00 UTC = 19:00 EAT.

## What the user's notes said vs what is true

| Claim from the user's research | Verified | Source |
|---|---|---|
| USD 10,000 in prizes | **True for cash.** $10,000 cash (5k / 3k / 2k). With Mozilla Otari credits the fund is $13,000. | Rules §8, Devpost overview |
| For browser AI agents | **Partly.** It is not "an agent that drives other websites". You build an **open agentic website**: a site that publishes its own agent network as JSON, which runs **in the visitor's browser** on the visitor's own LLM key, acts on the site through "site actions", and can call other sites' agent networks with consent. | Rules §4 "Project Requirements", repo README |
| Solo entries allowed | **True.** Individuals, teams and organisations may enter. | Rules §3 |
| Closes 11 Jan 2027 | **True.** Mon 11 Jan 2027, 08:00 PT = **19:00 Nairobi**. | Rules §1; overview says "16:00 UTC" |

## Organiser

- Sponsor and administrator: **Cognizant Technology Solutions Corporation**, Teaneck NJ, USA. Run on Devpost.
- Partners: Cognizant AI Lab, Mozilla (Otari), NANDA (MIT Media Lab), AWS, UT Austin School of Computing, AI Commons.
- Judges (listed): Babak Hodjat (Cognizant), Ramesh Raskar (MIT / NANDA), Risto Miikkulainen (UT Austin), Toto Bille (Mozilla.ai), Madisen Taylor (AI Commons).

## Dates (Nairobi time)

| Event | Official (PT) | Nairobi (EAT) |
|---|---|---|
| Submission period opens | Wed 11 Nov 2026, 20:00 PT | Thu 12 Nov 2026, 07:00 — **already open** |
| **Submission deadline** | Mon 11 Jan 2027, 08:00 PT | **Mon 11 Jan 2027, 19:00** |
| Judging | 11 Jan 10:00 PT – 18 Jan 17:00 PT | 11 Jan 21:00 – Tue 19 Jan 04:00 |
| Winners announced | on/around Tue 19 Jan 2027, 08:00 PT | Tue 19 Jan 2027, ~19:00 (public announcement ~20 Jan, at Davos) |
| Site must stay live | until at least 18 Jan 17:00 PT | until at least **Tue 19 Jan 04:00**; winners may be asked to keep it up longer |

Days left from today (21 Dec 2026): 21.

## Eligibility — Kenya is eligible

- Open to individuals of the age of majority where they live (18 in Kenya), teams of them, and legally existing organisations.
- Excluded: residents of places where US or local law forbids taking part, "including, but not limited to, Brazil, Quebec, Russia, Crimea, Cuba, Iran, and North Korea", and countries comprehensively sanctioned by US OFAC. **Kenya is not listed and is not under comprehensive OFAC sanctions**, so a Kenyan resident can enter and win.
- Excluded people: employees and families of Cognizant, Devpost and the partners (Employee Prize only), and judges' teams.
- Ryan can enter solo, with Gitahi as a team, or as Rytrix Technologies Limited (an organisation). A prize goes to the individual, to the team's Representative, or to the organisation. Winners must sign an affidavit; non-US residents may need a W-8BEN; the winner pays any fees and local tax.

## May work start now?

Yes. The submission period opened on 12 Nov 2026 and is running. Projects must be **new**, or an older project **significantly updated** after 12 Nov 2026 (explain the update). Ours is new. You can edit the Devpost submission as often as you like until the deadline.

## Required stack and protocol

- Must conform to the **Open Agentic Web specification** at `github.com/cognizant-ai-labs/agentic-web` as of the start of the submission period: **MVP Profile 0.2 or 0.3** (the same apart from fixed links and typos).
- The submitted URL must serve:
  1. a public, conforming `.json` that describes an agent network (Neuro SAN data model) and an `agent-manifest.json` that points to it;
  2. a `runtime` that runs the network **in the browser**;
  3. an interface where people or agents talk to the network;
  4. optionally, a place to set the LLM and key (BYOK);
  5. agents that act on the website, and optionally call other agentic websites or are called by them.
- Standard web tech; any static host works; HTTPS; `Access-Control-Allow-Origin: *` on the agent files. No backend needed.
- Visitors **bring their own key** (any OpenAI-compatible router, e.g. Otari, OpenAI, OpenRouter, Anthropic). A visitor's key must go only to the model provider, **never to our server** — breaking this disqualifies the entry. We may offer a no-key demo mode, but it must still run the network's instructions, behind the manifest's router URL.
- Irreversible actions must ask the visitor first; contacting a partner site must ask first.
- **Stage 1 is a pass/fail automated check**: `node conformance/check_site.mjs https://our-site/` from the repo. Judges run that exact script. It opens the page in headless Chrome, sends chat messages, and checks the manifest, network, CORS, router, grounded tool use, the "ask first" behaviour and key handling.

## What to submit (Devpost form)

- Public URL of the agentic site.
- Text description of features and functionality.
- **Demo video under 2 minutes**, public on **YouTube**. It must show the real site running in a browser, and the entrant explaining the project.
  - Video caution: the overview says "must include the Entrant explaining the Project (not AI generated)". The official rules say "should include the Entrant explaining". Both office-hour FAQs (24 Nov and 17 Dec) say "a voice-over tool" and "AI dubbing" are fine. The rules prevail where they differ. A Kokoro voice reading Ryan's own script is a voice-over tool, but this is a judgement call (see the user checklist).
  - No third-party trademarks, logos or copyrighted music without permission. So no KRA, Safaricom or M-Pesa logos on screen.
- One or more screenshots.
- If we use Otari: the Otari account email and one or two sentences on a problem we hit with Otari.
- Optional: community tools we built and shared (they count under Potential Impact).
- Everything in English.

## Judging

- Stage 1: pass/fail conformance (the script above).
- Stage 2, four **equally weighted** criteria:
  1. **Technological implementation**: how well it is built, how well it uses the spec.
  2. **Design**: a complete, coherent product, not a technical proof of concept.
  3. **Potential impact**: a credible, specific case for a real problem for a real audience, backed by the demo; plus any tools shared with the community.
  4. **Quality of the idea**: creative, non-obvious use of an open agentic website; real understanding of the problem space.
- Ties broken in that criterion order (technology first).
- Office-hour guidance: judges value **usefulness** most; read the form first, then the video, then the site. Entries are **grouped by use case and unique ones earn extra points**; copies of the pizza/coffee-shop examples stand out less. **Security and prompt-injection resistance "matter a lot."** Synthetic data is fine if labelled. Building our own partner sites is fine. A labelled persona switch for two-role flows is encouraged. Put keywords in the form (judges search forms and video transcripts). Judges may use small models; keep each agent simple.

## Competition snapshot

218 sites are on the community list (`docs/agentic_websites.md`). Kenya-related ones: a Nairobi aluminium shop (Olan Alum), Kenyan maize/beans procurement (SokoRelay) and a Kenyan market-price oracle (Mzigo). There is an MTN MoMo statement parser (Ghana/Uganda angle) and a German arrival/tax-ID guide (Ankommen). **Nothing covers KRA, iTax, PAYE, chamas or M-Pesa fees.**

## IP and licensing

- Ryan keeps ownership. Sponsor gets a non-exclusive licence to judge and three years of promotional use.
- Open-source dependencies are fine if we follow their licences and add our own work. The reference runtime is Apache-2.0 (check `runtime/LICENSE.txt`).
- Third-party data and APIs must be ones we may use.

## Sources

- Official rules: https://cognizant-agenticweb.devpost.com/rules (read 21 Dec 2026)
- Devpost overview: https://cognizant-agenticweb.devpost.com/
- Office hour FAQ, 17 Dec 2026: https://cognizant-agenticweb.devpost.com/updates/48335-office-hour-dec-17-summary-faq
- Office hour Q&A, 24 Nov 2026: https://cognizant-agenticweb.devpost.com/updates/47965-office-hour-nov-24-9am-pt-q-a-summary
- Updates page (conformance script notice, prizes, Otari credits gone): https://cognizant-agenticweb.devpost.com/updates
- Spec and starter repo: https://github.com/cognizant-ai-labs/agentic-web (spec `docs/worldwide_agentic_web_mvp_spec.md`, checker `conformance/check_site.mjs`, cloned at commit `59efd72`)
- Project site: https://worldwideagenticweb.org/
- Press release with the $13,000 figure: https://www.prnewswire.co.uk/news-releases/the-open-agentic-web-challenge-building-an-agent-economy-that-works-for-everyone-302937394.html
