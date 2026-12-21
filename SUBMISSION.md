# Devpost submission draft: Open Agentic Web Challenge

These are draft answers for Ryan to paste into the Devpost form. Nothing has been submitted.
Ryan enters **alone, as an individual**: no team members and no organisation. The text is written in the first person singular. The Devpost headings ("How we built it" and so on) are the form's own wording.
**Deadline: Mon 11 Jan 2027, 19:00 Nairobi time** (08:00 PT). Aim to submit by Thu 7 Jan.

---

## Project name

Ushuru Desk

## Elevator pitch (under 200 characters)

An open agentic website that gets a Kenyan employee's 2026 tax return ready: reads the P9, finds missed reliefs, imports the P9 from the employer's site by agent, and maps every figure to iTax.

## Site URL (the submitted URL)

https://ushuru-desk.vercel.app/

Partner site, a fictional demo employer: https://mbuyu-hr.vercel.app/

## Code repository ("Try it out" links)

- https://github.com/NguituiRyan/ushuru-desk (public)
- https://ushuru-desk.vercel.app/
- https://mbuyu-hr.vercel.app/

## Demo video (YouTube, under 2 minutes)

`<YouTube link: Ryan uploads video/out/ushuru-desk-demo.mp4 as Public or Unlisted>`

## About the project

### Inspiration

Every salaried Kenyan must file an annual income tax return, even when PAYE has already been deducted. For the 2026 year of income, the Finance Act 2026 moves the deadline from 30 June to **30 April 2027**: two months less, for millions of people. In 2025, KRA reported 79% of returns filed by the deadline, and iTax was overloaded on deadline day. The pain points are always the same. The pre-filled return locks its fields. People with two jobs suddenly owe tax because both employers gave personal relief. Insurance and pension reliefs that never reached the P9 are left unclaimed.

### What it does

Ushuru Desk is a tax-prep desk for salaried employees, with an assistant whose agents act on the page:

- **Reads your P9.** Type your totals, load a labelled synthetic sample, or import the P9 from your employer's own agentic website.
- **Works out the return line by line.** It uses the 2026 bands, personal relief, insurance relief (15%, up to KES 60,000), pension, the housing levy, SHIF, mortgage and post-retirement medical fund rules. Each line cites its legal source.
- **Explains the result.** Refund, tax to pay or nil balance, with findings in plain language, such as "your two employers each gave personal relief".
- **Maps it to iTax.** Numbered steps for the pre-filled "ITR for Employment Income Only" return, and which figure goes in which section.
- **Locks a return pack.** An irreversible action, so the page asks with its own dialog first.
- **Agent-to-agent P9 import.** The employee makes a one-time share code on the employer's HR portal and types it on Ushuru Desk's page. Ushuru Desk's agent asks the visitor's consent, then asks the employer's agent for the P9. The code and the salary figures travel as **private context** (`sly_data`), so no AI model ever reads them.
- **Shares a community tool.** `kenya_paye` is a public network at `https://ushuru-desk.vercel.app/kenya_paye`. Any agentic site, such as a payroll, HR or job-board site, can call it for monthly PAYE and net pay under the 2026 rules. Mbuyu Freight HR already does.

The desk never files, never logs in to iTax, and never asks for a password, KRA PIN or ID number. You file yourself.

### How we built it

- Two open agentic websites conforming to **MVP Profile 0.3**. Each publishes `agent-manifest.json` and Neuro SAN networks built from HOCON with the challenge's `agentify-website` builder, and runs the reference browser runtime. They are static sites on Vercel.
- `ushuru_desk` has a front agent and two specialists (`relief_checker`, `itax_guide`), plus a partner network on another origin (`mbuyu_hr`). `kenya_paye` is a single-purpose network published for other sites.
- **11 site actions** on Ushuru Desk and 3 on the employer site. All tax maths is done by the page's own JavaScript tax engine, never by the model. The model only decides what to call and explains the results.
- **Private context end to end:** `get_employer_share` puts the code in `sly_data`. `allow.to_downstream` passes only `p9_share_code`. The employer's bridge action `share_p9` (with `callerOrigins` limited to Ushuru Desk) reads it and writes `p9_figures`. `allow.to_upstream` and `from_downstream` let only that field back, and `apply_employer_p9` fills the page.
- **A no-key demo mode:** a scripted model behind the manifest's router (`/api/demo/v1`, flagged `mock: true`) follows the same network and tools, so anyone can try every flow. A visitor's own key goes straight to the model router they choose.
- The tax rules were researched from primary sources: the Finance Act 2026, the Income Tax Act and KRA's PAYE guidance. 13 automated tests check the maths, the privacy rules and the share-code flow. Both live sites pass the Stage 1 conformance check.

### Challenges we ran into

- **Getting the private-context flow right across origins.** The share code must reach the employer's bridge without ever entering a prompt or the consent card, and the figures must come back only to the page.
- **Iframe storage is partitioned**, so the employer's bridge cannot see a code created in the employer page's own storage. For the demo, each fictional employee has a fixed code, and the page says so. A real portal would issue random, expiring codes from its server.
- **Small models and long tool lists.** I kept each agent to a few tools and moved every calculation into site actions, so a small model only has to choose and explain.

### Accomplishments that we're proud of

- A real, timely problem: a shorter filing window, for an audience of millions of formal-sector employees. It is solved without ever touching credentials.
- Two cooperating sites, where agent-to-agent traffic carries sensitive data that no model sees.
- A reusable public PAYE network for the Kenyan agentic web.

### What we learned

Agentic websites work best when the page owns the truth: the agent should orchestrate and explain, while code computes and the page shows every change.

### What's next

- More income types (rental, turnover tax) and amended returns.
- A Kiswahili interface.
- Signed, expiring share codes issued from an HR system's server.
- Offering `kenya_paye` to payroll and HR sites.

## Built with (keywords)

open agentic web, neuro-san, agent network, multi-agent, agent-to-agent, sly_data, private context, BYOK, browser runtime, javascript, html, css, vercel, otari, kenya, KRA, iTax, PAYE, P9, income tax, tax return, fintech, civic tech, HR, payroll, privacy, prompt injection, consent

(KRA and iTax are named only as the subject. Neither logo appears anywhere.)

## Security and prompt-injection resistance (paste into the description or answer if asked)

- No credentials: no iTax login, and the agents are forbidden to ask for passwords, PINs or ID numbers.
- Sensitive data moves only as named `sly_data` fields, never in prompts, consent cards or replies.
- A consent card before any partner call. The page's own confirmation, with a balance check, before the irreversible action.
- The bridge action is limited to named caller origins, never `*`.
- Every agent treats tool results and partner replies as data. All amounts come from code, so injected text cannot change the tax maths.
- The visitor's key goes only to the model router (Stage 1 P6 passes). The worker sandbox CSP is `connect-src 'none'`.

## Community tools (optional field)

- `kenya_paye` network: https://ushuru-desk.vercel.app/kenya_paye. Monthly PAYE, NSSF, housing levy, SHIF and net pay for any gross salary under Kenya's 2026 rules, with sources. Mbuyu Freight HR calls it.

## Otari (only if Ryan uses an Otari key)

- Otari account email: `<Ryan fills in, if used>`
- A problem I hit with Otari: `<fill in from real testing, or leave out if Otari is not used>`

## Screenshots to upload

Files in `video/shots/` once the video is made:

1. The desk after "Load the Brian sample": two P9s and "Tax still to pay: KES 90,851".
2. The consent card for contacting Mbuyu Freight HR.
3. Employer 1 filled "imported from the employer's HR site".
4. The iTax map table.
5. The finalise dialog.
6. Mbuyu Freight HR with the share code on the page.

## Entrant

Individual: Ryan Nguitui, entering alone (decided 21 Dec 2026). Not a team, and not an organisation entry. On Devpost, submit from his personal account and add no teammates.
