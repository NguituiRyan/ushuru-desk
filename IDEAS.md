# Ideas, scored like a strict judge

The challenge wants an **open agentic website**, not a bot that drives other people's
sites. The site publishes its own agent network. The network runs in the visitor's browser
on the visitor's own key, acts on the site through site actions, and, with consent, calls
other sites' agent networks. Judges reward usefulness first, then unique use cases and
security. All four criteria carry equal weight. The scores below are projected for a
3-week solo build, out of 10.

Time left: 21 Dec 18:00 to 11 Jan 19:00 Nairobi, about 500 hours of calendar time.

## A. Ushuru Desk: KRA tax-return prep for salaried Kenyans (recommended)

Ushuru Desk helps a salaried worker prepare the annual iTax income tax return. Every
employee must file it by 30 June, and the 2026 returns open in January 2027, which is
judging month. The desk never logs in to iTax.

- **Agents:** the desk agent takes the request. A document agent reads a pasted P9 or
  payslip, locally in the browser. A reliefs coach asks about insurance, mortgage,
  pension, SHIF and the housing levy. A filing agent produces a field-by-field iTax
  worksheet.
- **Site actions:** the tax maths is deterministic code, never the LLM. It covers
  `compute_return`, `save_worksheet` and `explain_line`. "Download worksheet" is marked
  irreversible, so the page asks before it runs.
- **Partner sites (agentic web):** these are two labelled, synthetic sites. The first is
  Savanna Logistics HR, an employer that shares the employee's P9 figures with named
  origins only. The second is Jamii Life, an insurer that issues the premium certificate
  for insurance relief. The visitor approves each contact on a consent card. Only one
  named field (the employee number) crosses sites, and the key and the chat never do.
- **Persona switch:** the judge can act as the employee, or as Savanna Logistics HR.

| Criterion | Score | Why |
|---|---|---|
| Technological implementation | 8 | It uses everything the spec offers: site actions, an irreversible ask, peer calls with consent, deny-by-default `sly_data`, BYOK and a no-key demo router. Deterministic maths shows injection-safe design. |
| Design | 8 | It is a real product flow: paste the P9, answer a few questions, get the worksheet. |
| Potential impact | 9 | Every PAYE employee in Kenya must file. People pay cyber cafés to do it, and the June rush is notorious. Rytrix can keep it live at `ushuru.rytrix.co.ke` after the challenge. |
| Quality of idea | 8 | No tax entry is on the list of 218 sites. The employer-to-employee P9 handoff between agent networks is a non-obvious use of the agentic web. |
| **Total** | **33/40** | |

The skeptical judge's case against it: "tax rules could be wrong". We mitigate this by
pinning the year-of-income 2026 rules to KRA sources and showing the source on every line.
The desk prepares the return and does not file it, and the site says so plainly.

## B. Chama Desk: treasurer agent for savings groups

Chama Desk serves a savings group (chama). The treasurer pastes M-Pesa contribution SMS or
statements, and the agents reconcile who paid and work out arrears and fines. They also
draft the monthly WhatsApp report. When the group wants a loan, the desk calls a partner
SACCO's agent network for a quote, and submitting the application is irreversible. A
persona switch toggles between member and treasurer.

| Criterion | Score | Why |
|---|---|---|
| Technological implementation | 8 | It has the same spec coverage, and a negotiation step fits Cognizant's own blog on agent negotiation. |
| Design | 7 | Reconciling SMS needs careful UX and many edge cases. |
| Potential impact | 7 | The pain is real, but foreign judges know it less. The case needs statistics we must verify. |
| Quality of idea | 9 | It is very unique and very Kenyan. |
| **Total** | **31/40** | |

The case against it: parsing M-Pesa SMS reads as mock data, and the name "M-Pesa" is a
trademark that the video must avoid.

## C. Lipa Fee Finder: compare M-Pesa merchant payment fees

Lipa Fee Finder compares merchant payment fees. A merchant describes their sales, and the
agents compare Till, Paybill, Pochi and bank options.

| Criterion | Score | Why |
|---|---|---|
| Technological implementation | 6 | It is a calculator with a chat wrapper. |
| Design | 6 | |
| Potential impact | 6 | |
| Quality of idea | 4 | The judges said it outright: a site whose plain interface is simple gains little from an agent. |
| **Total** | **22/40** | |

The case against it: it is a fee table, it carries a trademark problem, and tariffs change.

## Recommendation

**A, Ushuru Desk.** It is the most useful idea, it hits the January filing season, judges
everywhere understand it, and its partner-site story shows exactly what the spec is for.
B is the fallback if Ryan prefers it.

## Minimum moves to the winning bar, ranked by points per hour

1. Pass Stage 1. Without it there is no score at all. Run `conformance/check_site.mjs` on
   the live URL early and often.
2. Get the core flow working end to end on a small model: paste the P9, get the reliefs
   questions, get the worksheet.
3. Ship a no-key demo mode, so a judge without a key still sees the network run, and a
   BYOK path so judges can use their own key.
4. Build two partner sites with consent cards and a persona switch. This is the "agentic
   web" proof.
5. Write the security section: deterministic maths, no credentials, an injection test,
   and a redacted P9.
6. Produce a video under 2 minutes, plus screenshots and keyword-rich form text.
7. Share a community tool: a reusable Kenya PAYE calculator as a site action or MCP-style
   module that other sites can call through the bridge. It counts under Impact.

## Do NOT do

- Log in to iTax or automate it. The terms forbid it, and it would need real credentials.
- Use real P9s or real KRA PINs. Use labelled synthetic data only.
- Build a custom runtime. Copy the reference runtime unchanged.
- Build a backend database or user accounts.
- Show logos or trademarks of the Kenya Revenue Authority or Safaricom in the video.
