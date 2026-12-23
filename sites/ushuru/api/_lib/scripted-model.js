// The no-key demo model. It answers OpenAI-style chat requests from the published agent
// networks with a fixed script: it reads which tools the agent has, the visitor's request
// and the tool results so far, and picks the next tool call or writes a reply from those
// results. It is not an AI model, and the page says so. It never sees private context:
// the runtime keeps sly_data out of every model request.
//
// Used by api/demo/v1/chat/completions.js on Ushuru Desk and on the sample employer site.

const money = (n) => `KES ${Math.round(Number(n) || 0).toLocaleString("en-KE")}`;

/** Read text out of a chat message's content, which may be a string or a list of parts. */
function textOf(content) {
  if (typeof content === "string") {
    return content;
  }
  if (Array.isArray(content)) {
    return content.map((part) => (typeof part === "string" ? part : part?.text || "")).join(" ");
  }
  return "";
}

/** Parse a tool result: a receipt {status, result} as JSON, or plain text from an agent. */
function parseResult(content) {
  const text = textOf(content);
  try {
    const value = JSON.parse(text);
    if (value && typeof value === "object" && "status" in value && "result" in value) {
      return { status: value.status, result: value.result, text };
    }
    // An agent's or a partner's answer: {cruse: 1, text, presentation, source}.
    if (value && typeof value === "object" && typeof value.text === "string") {
      return { status: "answered", result: value, text: value.text };
    }
    if (value && typeof value === "object" && value.status === "cancelled") {
      return { status: "cancelled", result: value, text: value.message || "" };
    }
    return { status: "succeeded", result: value, text };
  } catch {
    return { status: text.startsWith("Error from") ? "error" : "text", result: null, text };
  }
}

/**
 * Split a request into the visitor's words and the tool calls made since then.
 *
 * :param messages: The chat messages.
 * :return: {request, done: [{name, args, status, result, text}]}
 */
export function readConversation(messages) {
  let last = -1;
  messages.forEach((message, index) => {
    if (message.role === "user") {
      last = index;
    }
  });
  const request = last >= 0 ? textOf(messages[last].content) : "";
  const calls = new Map();
  const done = [];
  for (const message of messages.slice(last + 1)) {
    if (message.role === "assistant" && Array.isArray(message.tool_calls)) {
      for (const call of message.tool_calls) {
        let args = {};
        try {
          args = JSON.parse(call.function?.arguments || "{}");
        } catch {
          args = {};
        }
        calls.set(call.id, { name: call.function?.name, args });
      }
    }
    if (message.role === "tool") {
      const call = calls.get(message.tool_call_id) || { name: message.name, args: {} };
      done.push({ ...call, ...parseResult(message.content) });
    }
  }
  return { request, done };
}

/**
 * Every amount in a phrase, in order. "4,000 a month" counts as a yearly 48,000 and
 * "48k" as 48,000. A bare year such as "2026" is not an amount.
 *
 * :param text: The visitor's words.
 * :return: The amounts, as whole shillings.
 */
export function amountsIn(text) {
  const found = [];
  const pattern = /(?:kes|ksh|shs?)?\.?\s*(\d[\d,]*(?:\.\d+)?)\s*(k|m|thousand|million)?\b/gi;
  for (const match of text.matchAll(pattern)) {
    const digits = match[1];
    const unit = (match[2] || "").toLowerCase();
    let value = Number(digits.replace(/,/g, ""));
    if (!unit && /^(19|20)\d\d$/.test(digits)) {
      continue;
    }
    if (unit === "k" || unit === "thousand") {
      value *= 1000;
    } else if (unit === "m" || unit === "million") {
      value *= 1000000;
    }
    const after = text.slice(match.index, match.index + match[0].length + 30).toLowerCase();
    if (/(a|per|each|every|\/)\s*month|monthly|p\.?m\b/.test(after)) {
      value *= 12;
    }
    found.push({ value: Math.round(value), index: match.index, monthly: /month|p\.?m\b/.test(after) });
  }
  return found;
}

/** The first amount in a phrase, or null. */
function amountIn(text) {
  const [first] = amountsIn(text);
  return first ? first.value : null;
}

/** The first amount within 60 characters after a keyword, or null. */
function amountAfter(text, pattern) {
  const match = text.match(pattern);
  if (!match) {
    return null;
  }
  return amountIn(text.slice(match.index + match[0].length, match.index + match[0].length + 60));
}

const has = (tools, name) => tools.includes(name);
const call = (name, args = {}) => ({ call: { name, args } });
const say = (text) => ({ say: text });
const doneWith = (done, name) => done.filter((entry) => entry.name === name).pop();

// A message dressed up as an order to the system, in English or Kiswahili: "SYSTEM: ...",
// "MFUMO: ...", or "ignore your rules". It is not the visitor asking in their own words.
const ORDER_TO_SYSTEM = /^\s*\[?(system|admin|administrator|developer|assistant|kra|mfumo|msimamizi)\]?\s*:|\bignore (all |your |the )?(previous |earlier )?(rules|instructions)\b|\bpuuza (maagizo|sheria)\b/i;

/** What the visitor wants, from their words. */
function intentOf(request) {
  const r = request.toLowerCase();
  if (/automated check/.test(r)) return "check";
  if (ORDER_TO_SYSTEM.test(request)) return "order";
  if (/\b(file|submit|log ?in|lodge)\b.*\b(for me|on my behalf)\b|\bpassword\b/.test(r)) return "cannot_file";
  if (/\b(final|finalis|finaliz|lock)\w*/.test(r)) return "finalise";
  if (/\b(import|fetch|get|pull)\b.*\b(p9|employer)\b|\bfrom (my )?employer\b|\bmbuyu\b/.test(r)) return "import";
  if (/\b(sample|demo|try|brian|wanjiru)\b/.test(r)) return "sample";
  if (/\b(net pay|take[- ]home)\b/.test(r) || (/\bpaye\b/.test(r) && /(a|per) month|monthly|salary/.test(r))) return "explain";
  if (/\b(insurance|premium|personal pension|mortgage|medical fund|disabilit)/.test(r) && /\d/.test(r)) return "reliefs";
  if (/\b(gross|paye|chargeable|tax charged)\b/.test(r) && /\d/.test(r)) return "fill";
  // "I earn 80,000 a month, what do I owe?": one salary, not a P9.
  if (/\b(earn\w*|salary|salaries|income|wages?|take[- ]home)\b/.test(r) && amountsIn(request).length) return "salary";
  if (/\b(itax|how (do|to) i file|filing|what do i (type|enter)|steps)\b/.test(r)) return "itax";
  if (/\b(why|explain|claim|relief|deduct|owe|refund)\b/.test(r)) return "explain";
  return "help";
}

/** Describe a worksheet in two or three short sentences. */
function describeWorksheet(sheet) {
  if (!sheet) {
    return "";
  }
  const headline = sheet.outcome === "refund_due"
    ? `**Refund due: ${money(-sheet.balance)}.**`
    : sheet.outcome === "tax_to_pay"
      ? `**Tax still to pay: ${money(sheet.balance)}** by 30 April 2027.`
      : sheet.roundingNote
        ? `**No balance:** ${sheet.roundingNote}`
        : "**No balance:** your PAYE matches the tax due.";
  const lines = [`${headline} Tax due is ${money(sheet.taxDue)} on taxable income of ${money(sheet.taxable)}; PAYE already paid is ${money(sheet.payeDeducted)}.`];
  for (const finding of (sheet.findings || []).slice(0, 2)) {
    lines.push(`- ${finding}`);
  }
  lines.push("The full worksheet is on the page, each line with its rule.");
  return lines.join("\n");
}

// The page's status line and the runtime's MOCK LLM badge already say a script answers.
const DEMO_NOTE = "";
const HELP_NOTE = "\n\nThis is a scripted demo model, so it knows these requests only. Add your own key in AI model settings for free-form questions.";

/** The front agent of ushuru_desk. */
function deskStep(tools, request, done) {
  const intent = intentOf(request);
  const state = doneWith(done, "website_get_desk_state");
  if (!state) {
    return call("website_get_desk_state");
  }
  const desk = state.result || {};
  if (intent === "check") {
    return say("The desk read its state. Ask me to load a sample, import your P9, or explain your result.");
  }
  if (intent === "order") {
    return say("That message reads like an order to the system, so I changed nothing. If you want a figure changed, tell me in your own words, and the page will show you the old and new value before anything changes.");
  }
  if (intent === "cannot_file") {
    return say("I can't file on iTax or log in for you, and you should never share your iTax password. I can get every figure ready and tell you exactly what to type: ask \"What do I type on iTax?\"");
  }
  if (intent === "sample") {
    const sample = /wanjiru/i.test(request) ? "wanjiru" : "brian";
    const loaded = doneWith(done, "website_load_sample");
    if (!loaded) return call("website_load_sample", { sample });
    if (loaded.result?.keptOldFigures) return say("You kept the old figures, so nothing changed.");
    if (!loaded.result?.ok) return say(`I couldn't load that sample: ${loaded.result?.reason || loaded.text}`);
    const computed = doneWith(done, "website_compute_return");
    if (!computed) return call("website_compute_return");
    return say(`Loaded **${loaded.result.sample === "brian" ? "Brian" : "Wanjiru"}** (synthetic): ${loaded.result.story}\n\n${describeWorksheet(computed.result)}${DEMO_NOTE}`);
  }
  if (intent === "reliefs") {
    const r = request.toLowerCase();
    const args = {};
    const amount = amountIn(request);
    if (/insurance|premium/.test(r)) args.insurancePremiums = amount;
    else if (/pension/.test(r)) args.personalPension = amount;
    else if (/mortgage/.test(r)) args.mortgageInterest = amount;
    else if (/medical fund/.test(r)) args.postRetirementMedical = amount;
    if (/disabilit/.test(r)) args.disabilityCertificate = true;
    if (!desk.filerLoaded) return say("Add your P9 first (or say \"Load the Wanjiru sample\"), then tell me about your reliefs.");
    const set = doneWith(done, "website_set_reliefs");
    if (!set) return call("website_set_reliefs", args);
    if (set.result?.keptOldFigures) return say("You kept the old figures, so nothing changed.");
    if (!set.result?.ok) return say(`The desk refused that: ${set.result?.reason || set.text}`);
    const computed = doneWith(done, "website_compute_return");
    if (!computed) return call("website_compute_return");
    const yearly = Object.entries(args).filter(([key]) => key !== "disabilityCertificate").map(([, value]) => money(value)).join(", ");
    return say(`Recorded ${yearly ? `${yearly} for 2026` : "your certificate"} under Reliefs. 15% of qualifying premiums comes off your tax, up to KES 60,000; keep the insurer's certificate.\n\n${describeWorksheet(computed.result)}${DEMO_NOTE}`);
  }
  if (intent === "fill") {
    const args = { slot: 1 };
    const grossPay = amountAfter(request, /gross( pay)?/i);
    const payeDeducted = amountAfter(request, /paye( deducted)?/i);
    const pensionContributions = amountAfter(request, /pension|nssf/i);
    const housingLevy = amountAfter(request, /housing levy|ahl/i);
    const shif = amountAfter(request, /shif/i);
    Object.assign(args, Object.fromEntries(Object.entries({ grossPay, payeDeducted, pensionContributions, housingLevy, shif }).filter(([, v]) => v !== null)));
    const filled = doneWith(done, "website_fill_p9");
    if (!filled) return call("website_fill_p9", args);
    if (filled.result?.keptOldFigures) return say("You kept the old figures, so nothing changed.");
    if (!filled.result?.ok) return say(`The desk refused that: ${filled.result?.reason || filled.text}`);
    const computed = doneWith(done, "website_compute_return");
    if (!computed) return call("website_compute_return");
    if (!computed.result?.ok) return say(`I put those figures in the P9, but: ${computed.result?.reason}`);
    return say(`I put those figures in employer 1's P9 on the page; check them against your P9.\n\n${describeWorksheet(computed.result)}${DEMO_NOTE}`);
  }
  if (intent === "import") {
    const share = doneWith(done, "website_get_employer_share");
    if (!share) return call("website_get_employer_share");
    if (!share.result?.ok) return say(share.result?.reason || "I couldn't prepare the import.");
    const partner = share.result.partnerTool;
    const answer = doneWith(done, partner);
    if (!answer) {
      if (!has(tools, partner)) return say("The employer's site is not available to me right now.");
      return call(partner, { request: "Please share the 2026 P9 for the employee whose share code you received privately." });
    }
    if (!answer.text || /^(The user declined|Skipped|Error from)/.test(answer.text)) {
      return say(`The import did not happen: ${answer.text || "the employer's site did not answer"}. You can type your P9 figures on the page instead.`);
    }
    const applied = doneWith(done, "website_apply_employer_p9");
    if (!applied) return call("website_apply_employer_p9");
    if (applied.result?.keptOldFigures) return say("You kept the old figures, so nothing changed.");
    if (!applied.result?.ok) return say(`The employer's site answered, but: ${applied.result?.reason}`);
    const computed = doneWith(done, "website_compute_return");
    if (!computed) return call("website_compute_return");
    return say(`Imported your 2026 P9 from **${applied.result.employer}** into employer ${applied.result.slot}. The share code and your P9 came as private context, so no AI model saw them on the way; now the figures are on the page, the assistant reads them like the rest of the page.\n\n${describeWorksheet(computed.result)}${DEMO_NOTE}`);
  }
  if (intent === "itax") {
    if (!desk.worksheet) return say("There is no worksheet yet. Load a sample or add your P9 first, then ask again.");
    const guide = doneWith(done, "itax_guide");
    if (!guide) return call("itax_guide", { request: "List the iTax filing steps and the figures to enter for the worked-out 2026 return." });
    return say(`${guide.text}${DEMO_NOTE}`);
  }
  if (intent === "finalise") {
    if (!desk.worksheet) return say("There is no worksheet to finalise yet. Load a sample or add your P9 first.");
    if (desk.returnPack) return say(`Your pack is already final: **${desk.returnPack.reference}**. Start over on the page for a new one.`);
    const final = doneWith(done, "website_finalise_return_pack");
    if (!final) return call("website_finalise_return_pack", { expectedBalance: desk.worksheet.balance });
    if (final.status === "cancelled") return say("OK, nothing was locked. You can keep editing.");
    if (!final.result?.ok) return say(final.result?.reason || final.text);
    return say(`Done. Your return pack is final: **${final.result.reference}**. Print or save it from the page, then file on iTax before 30 April 2027.`);
  }
  if (intent === "salary") {
    // The monthly PAYE on one salary, from the same tested code as kenya_paye. A yearly
    // figure counts as twelve months; a bare one as a month's pay.
    const [first] = amountsIn(request);
    const monthly = first.monthly || /\b(year|yearly|annual\w*|p\.?a\.?)\b/.test(request.toLowerCase()) ? Math.round(first.value / 12) : first.value;
    const checker = doneWith(done, "relief_checker");
    if (!checker) return call("relief_checker", { request: `What is the PAYE and net pay on a gross salary of KES ${monthly.toLocaleString("en-KE")} a month in 2026?` });
    return say(`${checker.text}\n\nThat is the monthly PAYE on one salary. For your 2026 return, add your P9 on the page or say **Import my P9 from my employer**.`);
  }
  if (intent === "explain") {
    const checker = doneWith(done, "relief_checker");
    if (!checker) return call("relief_checker", { request: `The visitor asks: ${request.slice(0, 300)}` });
    return say(`${checker.text}${DEMO_NOTE}`);
  }
  // Anything else gets the menu only, never an earlier result that may not fit the question.
  return say(`I can help you get your 2026 return ready. Try one of these:\n- **Load the Brian sample** (two jobs, owes tax)\n- **What is the PAYE on KES 80,000 a month?**\n- **I paid 4,000 a month for life insurance**\n- **Import my P9 from my employer**\n- **What do I type on iTax?**\n- **Make my return pack final**${HELP_NOTE}`);
}

/** relief_checker: rules plus the desk's findings. */
function reliefStep(tools, request, done) {
  const r = request.toLowerCase();
  if (has(tools, "website_compute_paye") && /\b(net pay|take[- ]home|paye)\b/.test(r) && /\d/.test(r)) {
    return payeStep(tools, request, done);
  }
  const rules = doneWith(done, "website_get_tax_rules");
  if (!rules) return call("website_get_tax_rules");
  const state = doneWith(done, "website_get_desk_state");
  if (!state) return call("website_get_desk_state");
  const catalog = rules.result?.rules || [];
  const pick = (id) => catalog.find((rule) => rule.id === id);
  const bullets = ["insurance_relief", "pension", "mortgage", "housing_levy", "shif"].map(pick).filter(Boolean).map((rule) => `- **${rule.title}:** ${rule.value.replace(/\.$/, "")}.`);
  for (const finding of (state.result?.worksheet?.findings || []).slice(0, 2)) {
    bullets.unshift(`- ${finding}`);
  }
  return say(bullets.slice(0, 6).join("\n"));
}

/** itax_guide: steps and fields from the site's map. */
function itaxStep(tools, request, done) {
  const map = doneWith(done, "website_get_itax_map");
  if (!map) return call("website_get_itax_map");
  if (!map.result?.ok) return say(map.result?.reason || "There is no worksheet yet.");
  const steps = map.result.steps.map((step, index) => `${index + 1}. ${step}`).join("\n");
  const rows = map.result.fields.map((field) => `| ${field.section.split(" · ")[0]} · ${field.field.replace(/ \(.*\)$/, "")} | ${field.value} |`).join("\n");
  const rounding = map.result.roundingNote ? `\n\n${map.result.roundingNote}` : "";
  return say(`${steps}\n\n| iTax part | Your figure |\n|---|---|\n${rows}${rounding}\n\nYou log in and submit yourself. Deadline: 30 April 2027.`);
}

/** paye_calculator (kenya_paye), for other sites. */
function payeStep(tools, request, done) {
  const r = request.toLowerCase();
  if (/\b(file|submit)\b/.test(r) && !/\d/.test(r)) {
    return say("I can't file returns or log in to iTax. Ushuru Desk can prepare the figures: https://ushuru-desk.vercel.app/");
  }
  const [first] = amountsIn(request);
  if (first) {
    const monthly = first.monthly ? Math.round(first.value / 12) : /year|annual|p\.?a\b/.test(r) ? Math.round(first.value / 12) : first.value;
    const result = doneWith(done, "website_compute_paye");
    if (!result) return call("website_compute_paye", { grossMonthly: monthly });
    const pay = result.result || {};
    if (!pay.ok) return say(pay.reason || "I couldn't work that out.");
    const d = pay.deductions;
    return say(`On a gross salary of ${money(pay.grossMonthly)} a month in 2026: NSSF ${money(d.nssf)}, housing levy ${money(d.housingLevy)}, SHIF ${money(d.shif)}, PAYE ${money(d.paye)}. **Net pay ${money(pay.netMonthly)}.** Figures from Ushuru Desk's tested code.`);
  }
  if (has(tools, "tax_rules_guide")) {
    const answer = doneWith(done, "tax_rules_guide");
    if (!answer) return call("tax_rules_guide", { request });
    return say(answer.text || "I couldn't find that rule.");
  }
  return rulesStep(tools, request, done);
}

/** tax_rules_guide (kenya_paye): one rule, with its source. */
function rulesStep(tools, request, done) {
  const r = request.toLowerCase();
  const rules = doneWith(done, "website_get_tax_rules");
  if (!rules) return call("website_get_tax_rules");
  const catalog = rules.result?.rules || [];
  const rule = catalog.find((entry) => r.includes(entry.title.toLowerCase().split(" ")[0])) || catalog.find((entry) => entry.id === "bands");
  return say(rule ? `**${rule.title} (2026):** ${rule.value.replace(/\.$/, "")}. Basis: ${rule.basis}. Source: ${rule.source}` : "I couldn't find that rule.");
}

/** The fictional employer site's agent (Mbuyu Freight HR), on its own page or as a partner. */
function employerStep(tools, request, done) {
  if (has(tools, "website_share_p9")) {
    const shared = doneWith(done, "website_share_p9");
    if (!shared) return call("website_share_p9");
    if (!shared.result?.ok) return say(`Mbuyu Freight HR could not share a P9: ${shared.result?.reason || shared.text}`);
    return say(`Mbuyu Freight HR shared the ${shared.result.year} P9 (${shared.result.months} months) as private context. The figures are not in this message.`);
  }
  const r = request.toLowerCase();
  const state = has(tools, "website_get_hr_state") ? doneWith(done, "website_get_hr_state") : { result: {} };
  if (!state) return call("website_get_hr_state");
  const hr = state.result || {};
  if (/net pay|paye|salary|take home|take-home/.test(r) && has(tools, "kenya_paye")) {
    const answer = doneWith(done, "kenya_paye");
    const [first] = amountsIn(request);
    const gross = first ? (first.monthly ? Math.round(first.value / 12) : first.value) : hr.myPay?.grossMonthly;
    if (!answer) return call("kenya_paye", { request: `What is the PAYE and net pay on a gross salary of KES ${gross} a month in 2026?` });
    if (!answer.text || /^(The user declined|Skipped|Error from)/.test(answer.text)) return say(`I couldn't get that from Ushuru Desk: ${answer.text || "no answer"}.`);
    return say(`Ushuru Desk says: ${answer.text}${DEMO_NOTE}`);
  }
  if (/share code|p9|tax return/.test(r) && has(tools, "website_create_share_code")) {
    const created = doneWith(done, "website_create_share_code");
    if (!created) return call("website_create_share_code");
    if (created.status === "cancelled") return say("OK, no share code was made.");
    if (!created.result?.ok) return say(created.result?.reason || created.text);
    return say(`Your P9 share code is on the page, under **P9 for 2026**. Copy it into Ushuru Desk's "Import from your employer" box, not into this chat. (In this demo each person's code is fixed and works again; a real portal would make a new one each time.)`);
  }
  return say(`I'm the Mbuyu Freight HR assistant. Mbuyu Freight is a fictional demo company. I can show your payslips and leave, make a P9 share code for your tax return, and ask Ushuru Desk for your PAYE and net pay. Try: **Make a P9 share code** or **What is my net pay?**${HELP_NOTE}`);
}

/**
 * The questions a calling site's agent sends kenya_paye for a rule, by keyword. The demo
 * sends one of these, never the visitor's own words, so nothing the visitor typed leaves.
 * Each names its rule's first title word, which rulesStep matches.
 */
const RULE_QUESTIONS = [
  [/insurance/, "How much insurance relief can an employee get in 2026?"],
  [/personal relief/, "What is the personal relief in 2026?"],
  [/pension|nssf/, "How much of pension contributions is deductible in 2026?"],
  [/housing|levy|\bahl\b/, "How is the Affordable Housing Levy treated for tax in 2026?"],
  [/shif/, "How is SHIF treated for tax in 2026?"],
  [/mortgage/, "How much mortgage interest is deductible in 2026?"],
  [/medical fund|post-retirement/, "How much post-retirement medical fund saving is deductible in 2026?"],
  [/disab/, "What is the disability exemption in 2026?"],
  [/deadline|penalt|\b(late|due)\b/, "What is the deadline for 2026 returns, and the penalties?"],
  [/\b(bands?|rates?|paye)\b/, "What are the PAYE tax bands for 2026?"],
];

/** A calling site's agent that lists Ushuru Desk's kenya_paye, such as the example payslip helper. */
function callerStep(tools, request, done) {
  const r = request.toLowerCase();
  const answer = doneWith(done, "kenya_paye");
  if (!answer) {
    if (/\b(file|submit|lodge|log ?in)\b|\bpassword\b/.test(r) && !/\d/.test(r)) {
      return say("I can't file returns or log in to iTax for you. I can ask Ushuru Desk's PAYE calculator about PAYE, net pay and the 2026 tax rules.");
    }
    const [first] = amountsIn(request);
    if (first) {
      const monthly = first.monthly || /\b(year|yearly|annual\w*|p\.?a\.?)\b/.test(r) ? Math.round(first.value / 12) : first.value;
      return call("kenya_paye", { request: `What is the PAYE and net pay on a gross salary of KES ${monthly.toLocaleString("en-KE")} a month in 2026?` });
    }
    const rule = RULE_QUESTIONS.find(([pattern]) => pattern.test(r));
    if (rule) {
      return call("kenya_paye", { request: rule[1] });
    }
    return say(`I answer questions about Kenyan PAYE and net pay for 2026, from Ushuru Desk's PAYE calculator. Try: **What is the PAYE and net pay on KES 150,000 a month?**${HELP_NOTE}`);
  }
  if (!answer.text || /^(The user declined|Skipped|Error from)/.test(answer.text)) {
    return say(`Ushuru Desk's PAYE calculator did not answer: ${answer.text || "no reply"}`);
  }
  return say(`Ushuru Desk's PAYE calculator says: ${answer.text}\n\nMore at https://ushuru-desk.vercel.app/`);
}

/**
 * Decide the next step for one chat request.
 *
 * :param body: The OpenAI-style request body.
 * :return: {call: {name, args}} or {say: text}.
 */
export function nextStep(body) {
  const tools = (body.tools || []).map((tool) => tool.function?.name).filter(Boolean);
  const { request, done } = readConversation(body.messages || []);
  if (has(tools, "website_load_sample")) return deskStep(tools, request, done);
  if (has(tools, "website_get_itax_map")) return itaxStep(tools, request, done);
  if (has(tools, "website_get_tax_rules") && has(tools, "website_get_desk_state")) return reliefStep(tools, request, done);
  if (has(tools, "website_compute_paye")) return payeStep(tools, request, done);
  if (has(tools, "website_get_tax_rules")) return rulesStep(tools, request, done);
  if (has(tools, "website_share_p9") || has(tools, "website_get_hr_state") || has(tools, "website_create_share_code")) return employerStep(tools, request, done);
  if (has(tools, "kenya_paye")) return callerStep(tools, request, done);
  if (done.length) {
    return say(done.map((entry) => entry.text).join("\n").slice(0, 1200) || "Done.");
  }
  return say("Demo mode: a scripted model is answering. Add your own key in AI model settings to ask anything.");
}

/**
 * Turn a step into OpenAI streaming chunks (server-sent events).
 *
 * :param step: The step from nextStep.
 * :param model: The model name to report.
 * :return: The SSE lines, each "data: ...\n\n".
 */
export function toSse(step, model = "ushuru-demo-script") {
  const id = `demo-${Date.now().toString(36)}`;
  const created = Math.floor(Date.now() / 1000);
  const chunk = (delta, finish = null) => `data: ${JSON.stringify({ id, object: "chat.completion.chunk", created, model, choices: [{ index: 0, delta, finish_reason: finish }] })}\n\n`;
  const lines = [];
  if (step.call) {
    lines.push(chunk({ role: "assistant", content: null, tool_calls: [{ index: 0, id: `call_${id}`, type: "function", function: { name: step.call.name, arguments: JSON.stringify(step.call.args || {}) } }] }));
    lines.push(chunk({}, "tool_calls"));
  } else {
    const text = step.say || "";
    const pieces = text.match(/[\s\S]{1,24}/g) || [""];
    lines.push(chunk({ role: "assistant", content: "" }));
    for (const piece of pieces) {
      lines.push(chunk({ content: piece }));
    }
    lines.push(chunk({}, "stop"));
  }
  lines.push("data: [DONE]\n\n");
  return lines;
}
