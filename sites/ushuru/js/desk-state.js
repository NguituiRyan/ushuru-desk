// The desk's state and operations, with no DOM, so the page, the site actions and the Node
// tests share one set of rules. Every operation either changes the state and returns what
// it did, or refuses with {ok: false, reason} and changes nothing.
//
// Privacy: the filer's name, KRA PIN, employer PINs and share codes stay in this object.
// summary() and the results the agents read never contain them.
import { P9_FIELDS, RELIEF_FIELDS, TaxEngine } from "./tax-engine.js";
import { TaxRules } from "./tax-rules.js";
import { SampleData } from "./sample-data.js";
import { ItaxMap } from "./itax-map.js";

const MAX_EMPLOYERS = 3;

/** The demo employer sites the desk can import a P9 from, with consent. */
export const EMPLOYER_SITES = [
  {
    id: "mbuyu",
    name: "Mbuyu Freight Ltd (fictional)",
    tool: "mbuyu_hr",
  },
];

export class DeskState {
  constructor(storage = null) {
    this.storage = storage;
    this.listeners = [];
    this.reset();
    this.restore();
  }

  /** Start from an empty desk. */
  reset() {
    this.filer = { name: "", pin: "", sample: null };
    this.employers = [];
    this.reliefs = { insurancePremiums: 0, personalPension: 0, mortgageInterest: 0, postRetirementMedical: 0, disabilityCertificate: false };
    this.result = null;
    this.pack = null;
    this.employerLink = { site: "mbuyu", shareCode: "" };
    this.version = 0;
  }

  /**
   * Call a function after every change.
   *
   * :param listener: Receives this state.
   */
  onChange(listener) {
    this.listeners.push(listener);
  }

  changed() {
    this.version += 1;
    this.save();
    for (const listener of this.listeners) {
      listener(this);
    }
  }

  /** Keep the desk for this browser tab only. */
  save() {
    if (!this.storage) {
      return;
    }
    const kept = {
      filer: this.filer,
      employers: this.employers,
      reliefs: this.reliefs,
      pack: this.pack,
      employerLink: { site: this.employerLink.site, shareCode: "" },
    };
    this.storage.setItem("ushuru-desk", JSON.stringify(kept));
  }

  restore() {
    if (!this.storage) {
      return;
    }
    try {
      const kept = JSON.parse(this.storage.getItem("ushuru-desk") || "null");
      if (kept) {
        Object.assign(this, kept);
        this.employerLink = kept.employerLink || this.employerLink;
        this.recompute();
      }
    } catch {
      this.reset();
    }
  }

  /** Recompute the worksheet from the current figures, without announcing a change. */
  recompute() {
    if (!this.employers.length) {
      this.result = null;
      return;
    }
    const computed = TaxEngine.computeReturn(this.employers, this.reliefs, { employersExpected: this.employersExpected() });
    this.result = computed.ok ? computed : null;
  }

  /**
   * How many employers the filer had in 2026, as far as the page knows: a sample filer's
   * own count, or the employer boxes on the page when there are two or more and one has
   * no pay yet (the visitor opened a box for another job).
   *
   * :return: The number, or null when the page does not know.
   */
  employersExpected() {
    const sample = SampleData.FILERS.find((filer) => filer.id === this.filer.sample);
    const withPay = this.employers.filter((p9) => p9.grossPay > 0).length;
    const opened = this.employers.length > 1 && this.employers.length > withPay ? this.employers.length : 0;
    return Math.max(sample ? sample.employers.length : 0, opened) || null;
  }

  /**
   * How many employers are on the page, for the agents.
   *
   * :return: The employer boxes, those with P9 pay, the filer's employers in the year when
   *   the page knows them, and whether the page says there was only one.
   */
  employerCount() {
    const withP9Pay = this.employers.filter((p9) => p9.grossPay > 0).length;
    const inYear = this.employersExpected();
    return {
      onPage: this.employers.length,
      withP9Pay,
      inYear,
      onlyEmployer: inYear === 1 && withP9Pay === 1,
    };
  }

  /**
   * What the page shows, for the agents: figures, reliefs, the worksheet, the pack and
   * what the desk can do. No names, PINs or share codes.
   *
   * :param today: Today's date (a Date), for tests.
   * :return: The desk's state.
   */
  summary(today = new Date()) {
    return {
      today: today.toISOString().slice(0, 10),
      taxYear: TaxRules.YEAR,
      filingWindow: `${TaxRules.FILING_OPENS} to ${TaxRules.FILING_DEADLINE}`,
      filerLoaded: !!this.employers.length,
      sampleFiler: this.filer.sample,
      // inYear is null when the page does not know how many employers the filer had.
      employerCount: this.employerCount(),
      employers: this.employers.map((p9, index) => ({
        slot: index + 1,
        employer: p9.employer,
        source: p9.source || "typed on the page",
        months: p9.months || null,
        figures: Object.fromEntries(P9_FIELDS.map((field) => [field.key, p9[field.key] || 0])),
      })),
      reliefs: { ...this.reliefs },
      worksheet: this.result ? DeskState.worksheetSummary(this.result) : null,
      returnPack: this.pack ? { reference: this.pack.reference, finalisedAt: this.pack.finalisedAt, outcome: this.pack.outcome, amount: this.pack.amount } : null,
      employerImport: {
        employerSite: (EMPLOYER_SITES.find((site) => site.id === this.employerLink.site) || {}).name || null,
        shareCodeEntered: !!this.employerLink.shareCode,
        how: "The visitor types the P9 share code from their employer's HR site into the 'Import from your employer' box on this page. Agents never see the code.",
      },
      samples: SampleData.FILERS.map((filer) => ({ id: filer.id, name: filer.name, story: filer.story })),
      notSupported: [
        "Filing on iTax or logging in to iTax: the visitor files there themselves",
        "Business, rental, farming, foreign or investment income",
        "Turnover tax, VAT, withholding tax or company tax",
        "Amended returns, objections, waivers or refunds follow-up",
        "Paying tax (iTax gives the payment slip)",
      ],
    };
  }

  /**
   * The worksheet, as the agents read it.
   *
   * :param result: A computed return.
   * :return: The totals, the lines and the findings.
   */
  static worksheetSummary(result) {
    return {
      outcome: result.outcome,
      balance: result.balance,
      taxable: result.taxable,
      tax: result.tax,
      personalRelief: result.personalRelief,
      insuranceRelief: result.insuranceRelief,
      taxDue: result.taxDue,
      payeDeducted: result.payeDeducted,
      // Only when tax due and PAYE differ by payroll rounding the balance leaves out.
      ...(result.roundingNote ? { roundingDifference: result.roundingDifference, roundingNote: result.roundingNote } : {}),
      // Only with two or more P9s: what each employer treating its job as the only one added.
      ...(result.twoJobs ? { twoJobs: { extraPersonalRelief: result.twoJobs.extraPersonalRelief, bandEffect: result.twoJobs.bandEffect, other: result.twoJobs.other, total: result.twoJobs.total } } : {}),
      lines: result.lines.map((line) => ({ label: line.label, amount: line.amount, rule: line.rule })),
      findings: result.findings.map((finding) => finding.message),
    };
  }

  /**
   * Put P9 figures in one employer slot, as the visitor or the assistant gives them.
   * Leaves fields that are not given as they are.
   *
   * :param input: slot (1-3), employer, and any P9_FIELDS amounts.
   * :param source: Where the figures came from, shown on the page.
   * :return: The slot's figures, or a refusal.
   */
  fillP9(input, source = "typed on the page") {
    const slot = Number(input.slot || 1);
    if (!Number.isInteger(slot) || slot < 1 || slot > MAX_EMPLOYERS) {
      return { ok: false, reason: `The desk takes up to ${MAX_EMPLOYERS} employers: use slot 1 to ${MAX_EMPLOYERS}.` };
    }
    if (slot > this.employers.length + 1) {
      return { ok: false, reason: `Fill employer ${this.employers.length + 1} first.` };
    }
    if (this.pack) {
      return { ok: false, reason: `Return pack ${this.pack.reference} is final. Start a new desk to change the figures.` };
    }
    const next = { ...(this.employers[slot - 1] || { employer: "" }) };
    try {
      for (const field of P9_FIELDS) {
        if (Object.hasOwn(input, field.key)) {
          next[field.key] = TaxEngine.shillings(input[field.key]) || 0;
        }
      }
    } catch (error) {
      return { ok: false, reason: error.message };
    }
    if (typeof input.employer === "string" && input.employer.trim()) {
      next.employer = input.employer.trim().slice(0, 80);
    }
    if (!next.employer) {
      next.employer = `Employer ${slot}`;
    }
    next.source = source;
    this.employers[slot - 1] = next;
    this.recompute();
    this.changed();
    return { ok: true, slot, employer: next.employer, figures: Object.fromEntries(P9_FIELDS.map((field) => [field.key, next[field.key] || 0])) };
  }

  /**
   * What an operation would change on the desk, without changing it: the operation runs on
   * a copy, which runs the same checks, and the copy is compared with this desk.
   *
   * :param operation: A function that takes a DeskState and runs one operation on it,
   *   such as (desk) => desk.setReliefs({insurancePremiums: 400000}).
   * :return: {ok: true, changes: [{label, from, to}]}, empty when nothing would change, or
   *   the operation's own refusal.
   */
  preview(operation) {
    const copy = new DeskState(null);
    copy.filer = { ...this.filer };
    copy.employers = this.employers.map((p9) => ({ ...p9 }));
    copy.reliefs = { ...this.reliefs };
    copy.pack = this.pack;
    copy.employerLink = { ...this.employerLink };
    const result = operation(copy);
    if (!result || result.ok === false) {
      return result || { ok: false, reason: "Nothing would change." };
    }
    return { ok: true, changes: DeskState.changesBetween(this, copy) };
  }

  /**
   * True when the desk holds no figures at all: no employer and no relief.
   */
  isEmpty() {
    return this.employers.length === 0
      && RELIEF_FIELDS.every((field) => !this.reliefs[field.key])
      && !this.reliefs.disabilityCertificate;
  }

  /**
   * Every figure that differs between two desks, as the visitor reads it.
   *
   * :param before: The desk now.
   * :param after: The desk after the change.
   * :return: A list of {label, from, to}, in the page's order.
   */
  static changesBetween(before, after) {
    const kes = (n) => `KES ${Math.round(n || 0).toLocaleString("en-KE")}`;
    const changes = [];
    const slots = Math.max(before.employers.length, after.employers.length);
    for (let index = 0; index < slots; index += 1) {
      const old = before.employers[index];
      const next = after.employers[index];
      const name = (next || old).employer || `Employer ${index + 1}`;
      if (old && !next) {
        changes.push({ label: `${name}: its P9`, from: "on the desk", to: "removed" });
        continue;
      }
      if (old && next && old.employer !== next.employer) {
        changes.push({ label: `Employer ${index + 1}`, from: old.employer, to: next.employer });
      }
      for (const field of P9_FIELDS) {
        const from = old ? old[field.key] || 0 : 0;
        const to = next[field.key] || 0;
        if (!old || from !== to) {
          changes.push({ label: `${name}: ${field.label} (P9 column ${field.column})`, from: old ? kes(from) : "empty", to: kes(to) });
        }
      }
    }
    for (const field of RELIEF_FIELDS) {
      const from = before.reliefs[field.key] || 0;
      const to = after.reliefs[field.key] || 0;
      if (from !== to) {
        changes.push({ label: field.label, from: kes(from), to: kes(to) });
      }
    }
    if (!!before.reliefs.disabilityCertificate !== !!after.reliefs.disabilityCertificate) {
      changes.push({ label: "KRA disability exemption certificate for 2026", from: before.reliefs.disabilityCertificate ? "Yes" : "No", to: after.reliefs.disabilityCertificate ? "Yes" : "No" });
    }
    return changes;
  }

  /**
   * Remove one employer's P9.
   *
   * :param slot: The slot, 1 to 3.
   * :return: What was removed, or a refusal.
   */
  removeEmployer(slot) {
    if (this.pack) {
      return { ok: false, reason: `Return pack ${this.pack.reference} is final. Start a new desk to change the figures.` };
    }
    if (!this.employers[slot - 1]) {
      return { ok: false, reason: `There is no employer ${slot}.` };
    }
    const [removed] = this.employers.splice(slot - 1, 1);
    this.recompute();
    this.changed();
    return { ok: true, removed: removed.employer };
  }

  /**
   * Load one of the synthetic filers, replacing the desk. A final return pack is never
   * replaced silently: the assistant's load_sample is refused while one exists, and the
   * page's sample buttons pass replaceFinal only after the visitor confirms.
   *
   * :param id: The sample's id.
   * :param options: {replaceFinal: true} to replace a final pack the visitor agreed to clear.
   * :return: What was loaded, or a refusal.
   */
  loadSample(id, { replaceFinal = false } = {}) {
    const filer = SampleData.filer(id);
    if (!filer) {
      return { ok: false, reason: `There is no sample called "${id}". The samples are ${SampleData.FILERS.map((f) => f.id).join(" and ")}.` };
    }
    if (this.pack && !replaceFinal) {
      return { ok: false, reason: `Return pack ${this.pack.reference} is final, so nothing was loaded. Start over first: the visitor can press Start over on the page.` };
    }
    this.reset();
    this.filer = { name: filer.name, pin: filer.pin, sample: filer.id };
    this.employers = filer.employers.map((p9) => ({ ...p9, source: "sample P9 (synthetic)" }));
    this.recompute();
    this.changed();
    return { ok: true, sample: filer.id, story: filer.story, employers: this.employers.map((p9) => p9.employer) };
  }

  /**
   * Set the reliefs and deductions that are not on the P9. Leaves fields that are not
   * given as they are.
   *
   * :param input: Any RELIEF_FIELDS amounts and disabilityCertificate.
   * :return: The reliefs now on the desk, or a refusal.
   */
  setReliefs(input) {
    if (this.pack) {
      return { ok: false, reason: `Return pack ${this.pack.reference} is final. Start a new desk to change it.` };
    }
    const next = { ...this.reliefs };
    try {
      for (const field of RELIEF_FIELDS) {
        if (Object.hasOwn(input, field.key)) {
          next[field.key] = TaxEngine.shillings(input[field.key]) || 0;
        }
      }
    } catch (error) {
      return { ok: false, reason: error.message };
    }
    if (Object.hasOwn(input, "disabilityCertificate")) {
      next.disabilityCertificate = input.disabilityCertificate === true;
    }
    this.reliefs = next;
    this.recompute();
    this.changed();
    return { ok: true, reliefs: { ...next } };
  }

  /**
   * Work out the return from the figures on the desk and show it.
   *
   * :return: The worksheet, or a refusal.
   */
  computeReturn() {
    const computed = TaxEngine.computeReturn(this.employers, this.reliefs, { employersExpected: this.employersExpected() });
    if (!computed.ok) {
      return computed;
    }
    this.result = computed;
    this.changed();
    return { ok: true, ...DeskState.worksheetSummary(computed) };
  }

  /**
   * Where each worksheet figure goes on the iTax return.
   *
   * :return: The steps and fields, or a refusal when there is no worksheet yet.
   */
  itaxMap() {
    if (!this.result) {
      return { ok: false, reason: "There is no worksheet yet. Add a P9 and compute the return first." };
    }
    return { ok: true, ...ItaxMap.forReturn(this.result, this.employers.length) };
  }

  /**
   * Check, without changing anything, that the return pack can be made final.
   *
   * :param expectedBalance: The balance the visitor was shown.
   * :return: The details the confirmation shows, or a refusal.
   */
  checkFinalise(expectedBalance) {
    if (this.pack) {
      return { ok: false, reason: `This desk already has a final return pack, ${this.pack.reference}.` };
    }
    if (!this.result) {
      return { ok: false, reason: "Compute the return before you make the pack final." };
    }
    if (Number(expectedBalance) !== this.result.balance) {
      return { ok: false, reason: `The balance is now ${this.result.balance}, not ${expectedBalance}: the figures changed. Check the worksheet again.` };
    }
    return {
      ok: true,
      outcome: this.result.outcome,
      balance: this.result.balance,
      employers: this.employers.map((p9) => p9.employer),
      taxDue: this.result.taxDue,
      payeDeducted: this.result.payeDeducted,
      roundingDifference: this.result.roundingDifference,
    };
  }

  /**
   * Make the return pack final: lock the figures under a reference, ready to copy into
   * iTax. Cannot be undone; a change needs a new desk.
   *
   * :param expectedBalance: The balance the visitor confirmed.
   * :param now: The time, for tests.
   * :return: The pack's reference and outcome, or a refusal.
   */
  finalisePack(expectedBalance, now = new Date()) {
    const check = this.checkFinalise(expectedBalance);
    if (!check.ok) {
      return check;
    }
    const stamp = now.toISOString();
    const reference = `UD-${TaxRules.YEAR}-${stamp.slice(5, 10).replace("-", "")}${stamp.slice(11, 16).replace(":", "")}-${String(this.result.taxDue % 997).padStart(3, "0")}`;
    this.pack = {
      reference,
      finalisedAt: stamp,
      outcome: this.result.outcome,
      amount: Math.abs(this.result.balance),
      worksheet: DeskState.worksheetSummary(this.result),
      itax: ItaxMap.forReturn(this.result, this.employers.length),
    };
    this.changed();
    return {
      ok: true,
      reference,
      outcome: this.pack.outcome,
      amount: this.pack.amount,
      ...(this.result.roundingNote ? { roundingNote: this.result.roundingNote } : {}),
      next: "Print or save the pack from the page, then file on iTax before 30 April 2027.",
    };
  }

  /**
   * Hand the typed share code to the runtime as private context, for the employer's site.
   *
   * :return: The employer and whether a code is there, with the code in sly_data.
   */
  employerShare() {
    const site = EMPLOYER_SITES.find((entry) => entry.id === this.employerLink.site);
    if (!site) {
      return { ok: false, reason: "Choose your employer in the Import from your employer box first." };
    }
    if (!this.employerLink.shareCode) {
      return { ok: false, reason: "Type the P9 share code from your employer's HR site in the Import from your employer box on this page. Do not type it in the chat." };
    }
    return {
      ok: true,
      employerSite: site.name,
      partnerTool: site.tool,
      shareCodeReady: true,
      sly_data: { p9_share_code: this.employerLink.shareCode },
    };
  }

  /**
   * Fill an employer slot from the P9 an employer's site sent back as private context.
   *
   * The partner's data is untrusted. Only its numbers are used, each checked as an amount
   * in shillings, and its year and months are checked too. The employer's name comes from
   * this page's own list of employer sites, never from the partner, so text the partner
   * sends can reach neither the page nor the agents.
   *
   * :param figures: The p9_figures private context, or nothing.
   * :return: What was filled, without the figures' identifiers, or a refusal.
   */
  applyEmployerP9(figures) {
    if (!figures || typeof figures !== "object" || Array.isArray(figures)) {
      return { ok: false, reason: "No P9 has arrived from the employer's site yet. Ask the employer's site for it first (the visitor approves the request)." };
    }
    const site = EMPLOYER_SITES.find((entry) => entry.id === this.employerLink.site);
    if (!site) {
      return { ok: false, reason: "Choose your employer in the Import from your employer box first." };
    }
    if (Number(figures.year) !== TaxRules.YEAR) {
      return { ok: false, reason: `The employer's site sent a P9 for another year. The desk takes only ${TaxRules.YEAR} P9s, so nothing was filled.` };
    }
    const months = figures.months === undefined ? 12 : Number(figures.months);
    if (!Number.isInteger(months) || months < 1 || months > 12) {
      return { ok: false, reason: "The employer's site sent a P9 with an impossible number of months, so nothing was filled." };
    }
    const slot = this.employers.findIndex((p9) => p9.employer === site.name) + 1 || this.employers.length + 1;
    const input = { slot, employer: site.name };
    for (const field of P9_FIELDS) {
      input[field.key] = figures[field.key];
    }
    const filled = this.fillP9(input, `imported from the employer's HR site: ${site.name}`);
    if (!filled.ok) {
      return filled;
    }
    this.employers[filled.slot - 1].months = months;
    this.employerLink.shareCode = "";
    this.changed();
    return { ok: true, slot: filled.slot, employer: site.name, fieldsFilled: P9_FIELDS.length, year: TaxRules.YEAR, months };
  }
}
