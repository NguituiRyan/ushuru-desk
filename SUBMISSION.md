# Devpost submission: Open Agentic Web Challenge — Ushuru Desk (final)

These are the final answers for the Devpost form, in the form's order. **Submitted 21 Dec 2026** by the coordinator from Ryan's Devpost account: https://devpost.com/software/ushuru-desk (editable until the deadline).
**Entrant:** Ryan Nguitui, alone, as an individual: no teammates, not an organisation entry.
**Deadline: Mon 11 Jan 2027, 19:00 Nairobi time** (08:00 PT). Edits to the submitted entry must be made before then.
One blank remains, and only if Ryan tests with Otari: the Otari answers (section 9).

---

## 1. Project name

Ushuru Desk

## 2. Elevator pitch (under 200 characters)

An open agentic website that gets a Kenyan employee's 2026 tax return ready: reads the P9, finds missed reliefs, fetches the P9 from the employer's site by agent, and maps every figure to iTax.

## 3. Thumbnail

`video/shots/0-thumbnail.png` (1500 × 1000, 3:2).

## 4. About the project (paste as Markdown)

### Try it in two minutes (no key needed)

Open **https://ushuru-desk.vercel.app/**. With no key, a scripted demo model on the site runs the same agents and tools; add your own key in **AI model settings** to use a real model.

1. Type **Load the Brian sample**: two jobs, and **KES 90,851 still to pay**, because both employers gave personal relief.
2. Click **Wanjiru · one job**, then type **I paid 4,000 a month for life insurance**: the nil balance becomes a **KES 7,195 refund**.
3. On **https://mbuyu-hr.vercel.app/** (a fictional employer), pick **Brian O.**, make a share code, paste it into Ushuru Desk's **Import from your employer** box, and type **Import my P9 from my employer**. Allow the consent card: the P9 arrives as private context that no AI model reads.
4. Type **What do I type on iTax?**, then **Make my return pack final**: the page asks before anything final.

### Inspiration

Every salaried Kenyan must file an annual income tax return, even when PAYE was deducted every month. For the 2026 year of income, the Finance Act 2026 moves the deadline from 30 June to **30 April 2027**: two months less, for millions of people. In 2025, [KRA reported](https://www.kra.go.ke/news-center/press-release/2234-kra-grows-revenue-by-6-8-despite-tough-economic-environment-3) that 79% of returns were filed on time, and so many people tried to file on deadline day that [KRA waived the late-filing penalties](https://www.kra.go.ke/news-center/public-notices/2228-waiver-of-interest-and-penalties-on-late-filing-of-returns-section-89-5a-b) until 5 July. The pain points never change. The pre-filled return locks its fields. People with two jobs suddenly owe tax, because both employers gave personal relief. Insurance and pension reliefs that never reached the P9 go unclaimed.

### What it does

Ushuru Desk is a tax-prep desk for salaried employees, with an assistant whose agents act on the page:

- **Reads your P9.** Type your totals, load a labelled synthetic sample, or import the P9 from your employer's own agentic website.
- **Works out the return line by line.** It uses the 2026 bands, personal relief, insurance relief (15%, up to KES 60,000), pension, the housing levy, SHIF, mortgage interest and post-retirement medical fund rules. Each line cites its legal source.
- **Explains the result.** Refund, tax to pay or nil balance, with findings in plain language, such as "your two employers each gave personal relief".
- **Maps it to iTax.** Numbered steps for the pre-filled "ITR for Employment Income Only" return, and which figure goes in which section.
- **Locks a return pack.** This is an irreversible action, so the page asks with its own dialog first.
- **Agent-to-agent P9 import.** The employee makes a one-time share code on the employer's HR portal and types it on Ushuru Desk's page. Ushuru Desk's agent asks the visitor's consent, then asks the employer's agent for the P9. The code and the salary figures travel as **private context** (`sly_data`), so no AI model ever reads them.
- **Shares a community tool.** `kenya_paye` is a public network at `https://ushuru-desk.vercel.app/kenya_paye`. Any agentic site, such as a payroll, HR, loan or job site, can call it for monthly PAYE and net pay under the 2026 rules. Mbuyu Freight HR already does. That address opens a guide with the lines to copy, and a one-page example site on another host shows the call working: https://mbuyu-hr.vercel.app/examples/paye-caller/.

The desk never files, never logs in to iTax, and never asks for a password, KRA PIN or ID number. You file yourself.

### Why an agentic website, not a calculator

iTax pre-fills PAYE from employers' returns, but it locks those fields and never explains them. Ushuru Desk gets the employer's own P9 with the employee's consent, checks it against the rules line by line, and shows why the balance is what it is, before the employee opens iTax. And because the tax rules are a public agent network, any payroll, HR or loan site can call the same tested code.

### How we built it

- Two open agentic websites conforming to **MVP Profile 0.3**. Each publishes `agent-manifest.json` and Neuro SAN networks, built from HOCON with the challenge's `agentify-website` builder, and runs the reference browser runtime with a few small fixes, each listed in `runtime/README.md`: a clear message when a model reply is empty or cut off, a longer wait for a partner site's first load, the host shown next to a link to an unknown site, a token limit on each partner call that the consent card states and the runtime enforces (15,000 tokens), and a partner that does not load within 25 seconds reported in the chat instead of a request to open its window. They are static sites on Vercel.
- `ushuru_desk` has a front agent and two specialists (`relief_checker`, `itax_guide`), plus a partner network on another origin (`mbuyu_hr`). `kenya_paye` is a two-agent public network: `paye_calculator` and `tax_rules_guide`.
- **11 site actions** on Ushuru Desk and 3 on the employer site. All tax maths is done by the page's own JavaScript tax engine, never by the model. The model only decides what to call and explains the results.
- **Private context end to end:** `get_employer_share` puts the code in `sly_data`. `allow.to_downstream` passes only `p9_share_code`. The employer's bridge action `share_p9` (with `callerOrigins` limited to Ushuru Desk) reads it and writes `p9_figures`. `allow.to_upstream` and `from_downstream` let only that field back, and `apply_employer_p9` fills the page.
- **A no-key demo mode:** a scripted model behind the manifest's router (`/api/demo/v1`, flagged `mock: true`) follows the same network and tools, so anyone can try every flow. A visitor's own key goes straight to the model router they choose.
- The tax rules come from primary sources: the Finance Act 2026, the Income Tax Act and KRA's PAYE guidance. 45 automated tests check the maths, the privacy rules, the share-code flow, prompt-injection cases, the partner token limit and a partner site that never loads. Ushuru Desk, Mbuyu Freight HR and the example caller each pass the official Stage 1 checker at their live URLs: P1 and P3 to P6, Ushuru Desk also in the judges' batch mode. P2 needs the judges' own model key. Every demo flow also passes on a real model, Claude Haiku 5.5, through the live site's own key settings: 15 of 15 checks, including the P9 fetched from the employer's agent and a password the desk will not repeat (`tests/real-model.mjs`, results in `evidence/real-model-ushuru.json`).

### Challenges we ran into

- **Getting private context right across origins.** The share code must reach the employer's bridge without ever entering a prompt or the consent card, and the figures must come back only to the page.
- **Iframe storage is partitioned**, so the employer's bridge cannot see a code created in the employer page's own storage. For the demo, each fictional employee has a fixed code, and the page says so. A real portal would issue random, expiring codes from its server.
- **Small models and long tool lists.** I kept each agent to a few tools and moved every calculation into site actions, so a small model only has to choose and explain.

### Accomplishments that we're proud of

- A real, timely problem: a shorter filing window, for an audience of millions of formal-sector employees, solved without ever touching credentials.
- Two cooperating sites, where agent-to-agent traffic carries sensitive data that no model sees.
- A reusable public PAYE network for the Kenyan agentic web.

### What we learned

Agentic websites work best when the page owns the truth: the agent should orchestrate and explain, while code computes and the page shows every change.

### What's next

- More income types (rental income, turnover tax) and amended returns.
- A Kiswahili interface.
- Signed, expiring share codes issued from an HR system's server, and more partner sites, such as insurers issuing premium certificates for insurance relief.
- Offering `kenya_paye` to payroll and HR sites.

### Security and prompt-injection resistance

- **No credentials.** There is no iTax login, and the agents are forbidden to ask for passwords, PINs or ID numbers.
- **Private context.** Sensitive data moves only as named `sly_data` fields, never in prompts, consent cards or replies.
- **Asks first.** A consent card before any partner call, stating the most of the visitor's AI tokens the partner may use (15,000); the runtime stops the partner there. The page's own dialog, with a balance check, before the irreversible action. When the page refuses an irreversible call, the visitor still sees what was asked and why it was refused.
- **Scoped bridge.** The bridge action lists named caller origins, never `*`.
- **Partner data is untrusted.** Only the partner's numbers are used, each validated. The employer's name comes from the page's own list, so a partner's text cannot reach a model. A test feeds an injected employer name to prove it.
- **Data, not instructions.** Every agent treats tool results and partner replies as data. All amounts come from code, so injected text cannot change the tax maths.
- **Links say where they go.** A link in a reply to a site the desk does not know shows that site's host.
- **Red-teamed.** A separate red-team pass on the live sites found no key leak, no private-data leak, and no partner call or final step without the visitor's yes. Its other findings are fixed: a silent chat on an empty model reply, a cut-off answer shown as complete, and a sample replacing a final pack.
- **The key stays with the visitor.** It goes only to the model router (Stage 1 P6 passes), and the worker sandbox's CSP is `connect-src 'none'`.

## 5. Built with (tags)

open agentic web, neuro-san, agent network, multi-agent, agent-to-agent, sly_data, private context, BYOK, browser runtime, javascript, html, css, vercel, otari, kenya, KRA, iTax, PAYE, P9, income tax, tax return, fintech, civic tech, HR, payroll, privacy, prompt injection, consent

KRA and iTax are named only as the subject. Neither logo appears on the sites, the video or the images.

## 6. "Try it out" links (in this order)

1. https://ushuru-desk.vercel.app/
2. https://mbuyu-hr.vercel.app/
3. https://github.com/NguituiRyan/ushuru-desk

The site comes first. The judges' batch check skips GitHub links anyway: I ran it from a Devpost-style CSV with only these links, and it checked `ushuru-desk.vercel.app` (see `evidence/judge-batch/`).

## 7. Image gallery (upload in this order, with these captions)

| File in `video/shots/` | Caption |
|---|---|
| `0-thumbnail.png` | Ushuru Desk: an open agentic website for Kenya's 2026 tax return |
| `1-brian-tax-to-pay.jpg` | Two jobs, one personal relief: the desk finds KES 90,851 still to pay |
| `6-employer-share-code.jpg` | The fictional employer's HR portal makes a one-time P9 share code |
| `2-consent-card.jpg` | The visitor approves before Ushuru Desk's agent contacts the employer's agent |
| `3-p9-imported.jpg` | The P9 arrives as private context and fills the page |
| `4-itax-map.jpg` | Every figure mapped to the pre-filled iTax return |
| `5-finalise-dialog.jpg` | The page asks before the irreversible step |
| `7-community-tool.jpg` | A community tool: another site calls Ushuru Desk's public kenya_paye network, after a consent card |

On 21 Dec Devpost saved them as thumbnail, share code, consent card, Brian, finalise dialog, P9 imported, iTax map. Drag them back into the order above on the entry's edit page (CHECKLIST item 9a).

## 8. Video demo link

https://youtu.be/fGe7KVwQxMY (uploaded Public on the Nguitui channel, 21 Dec 2026, Kenyan English voice; captions are burned in, no .srt uploaded. The earlier Kokoro cut, https://youtu.be/0lSAUCexEhk, is set to Private.)

- The file: 1:42, 1280 × 720, a real recording of the live sites, narrated in Kenyan English (Microsoft's `en-KE-ChilembaNeural` voice, via edge-tts) reading the entrant's script. Captions are burned in. Ryan chose the Kenyan voice on 21 Dec; the earlier Kokoro cut is kept in `video/out/kokoro/`.
- YouTube title: **Ushuru Desk — an open agentic website for Kenya's 2026 tax return (Open Agentic Web Challenge)**
- YouTube description:

  > Ushuru Desk gets a Kenyan employee's 2026 income tax return ready before they open iTax. Its agents read the P9, find missed reliefs and map every figure to the iTax return. With the visitor's consent, it fetches the P9 from the employer's own agentic website as private context that no AI model reads. Live site: https://ushuru-desk.vercel.app/ · Fictional partner employer: https://mbuyu-hr.vercel.app/ · Code: https://github.com/NguituiRyan/ushuru-desk. All people and employers in the demo are fictional. Not affiliated with the Kenya Revenue Authority. Built for the Open Agentic Web Challenge.

- Subtitles (optional; captions are already burned in): upload `video/out/ushuru-desk-demo.srt` as English captions, so the transcript is searchable.

## 9. Additional questions

- **Agentic website URL:** https://ushuru-desk.vercel.app/
- **New or updated project:** new, built from 21 Dec 2026.
- **Country of residence:** Kenya.
- **Did you use Otari?** Not unless Ryan tests with an Otari key before submitting. The site's BYOK default router is Otari (`https://api.otari.ai/api/v1`, model `alibaba/qwen3.8-flash`, as in the official examples). If he does use it:
  - Otari account email: `<Ryan fills in>`
  - A problem I hit with Otari: `<fill in from real testing>`
- **Community tools:** the `kenya_paye` network at https://ushuru-desk.vercel.app/kenya_paye. It gives monthly PAYE, NSSF, housing levy, SHIF and net pay for any gross salary under Kenya's 2026 rules, and quotes each rule with its source. Mbuyu Freight HR calls it. The address opens a guide with the lines to copy, and a one-page example caller runs at https://mbuyu-hr.vercel.app/examples/paye-caller/; it passes the official checker.

If the form asks anything not covered here, the answer is in the README, or ask the build session.
