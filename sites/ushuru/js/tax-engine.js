// The desk's tax maths: plain, deterministic functions over TaxRules. No model ever does
// these sums. The page, its site actions, the shared bridge action and the tests all call
// this one module, so they always agree.
import { TaxRules } from "./tax-rules.js";

/** The P9 fields the desk reads, in P9 column order, with their labels. */
export const P9_FIELDS = [
  { key: "grossPay", column: "D", label: "Total gross pay" },
  { key: "pensionContributions", column: "E", label: "Your pension and NSSF contributions" },
  { key: "housingLevy", column: "F", label: "Affordable Housing Levy deducted" },
  { key: "shif", column: "G", label: "SHIF deducted" },
  { key: "mortgageInterest", column: "I", label: "Owner-occupied mortgage interest" },
  { key: "chargeablePay", column: "K", label: "Chargeable pay" },
  { key: "taxCharged", column: "L", label: "Tax charged" },
  { key: "personalRelief", column: "M", label: "Personal relief given" },
  { key: "insuranceRelief", column: "N", label: "Insurance relief given" },
  { key: "payeDeducted", column: "O", label: "PAYE tax deducted" },
];

/** The reliefs and deductions a visitor can add that are not on their P9. */
export const RELIEF_FIELDS = [
  { key: "insurancePremiums", label: "Life, education or health insurance premiums you paid yourself in 2026" },
  { key: "personalPension", label: "Pension contributions you paid yourself (not through payroll)" },
  { key: "mortgageInterest", label: "Mortgage interest on your own home not on your P9" },
  { key: "postRetirementMedical", label: "Post-retirement medical fund contributions" },
];

export class TaxEngine {
  /** A gap between tax due and PAYE under this many shillings is payroll rounding. */
  static ROUNDING_LIMIT = 50;

  /**
   * Turn a value into whole shillings, refusing anything that is not a sum of money.
   *
   * :param value: A number or a numeric string, with or without commas.
   * :return: The whole number, or null when the value is empty.
   * :raises Error: When the value is not a non-negative amount.
   */
  static shillings(value) {
    if (value === null || value === undefined || value === "") {
      return null;
    }
    const text = typeof value === "number" ? "" : String(value).replace(/[,\s]|KES|Ksh/gi, "");
    // "1.000" or "150.000.000" is dots between thousands, which would read as KES 1 or 150.
    if (/^\d{1,3}(\.\d{3})+$/.test(text)) {
      throw new Error(`"${value}" has dots between thousands. Type ${text.replace(/\./g, ",")} or ${text.replace(/\./g, "")} instead.`);
    }
    const number = typeof value === "number" ? value : Number(text);
    if (!Number.isFinite(number) || number < 0 || number > 1e10) {
      throw new Error(`"${value}" is not an amount in shillings.`);
    }
    return Math.round(number);
  }

  /**
   * Tax on a yearly taxable income, band by band.
   *
   * :param taxable: Taxable income for the year, in shillings.
   * :return: The tax and the band lines that make it up.
   */
  static bandTax(taxable) {
    const lines = [];
    let lower = 0;
    let total = 0;
    for (const band of TaxRules.BANDS) {
      if (taxable <= lower) {
        break;
      }
      const top = band.upTo === null ? taxable : Math.min(taxable, band.upTo);
      const slice = top - lower;
      const tax = slice * band.rate;
      lines.push({ band: band.label, rate: band.rate, amount: slice, tax: Math.round(tax) });
      total += tax;
      lower = band.upTo === null ? taxable : band.upTo;
    }
    return { tax: Math.round(total), lines };
  }

  /**
   * Add up the P9s of every employer the visitor had in the year.
   *
   * :param employers: The P9s, each with the P9_FIELDS keys.
   * :return: The totals by key.
   */
  static totals(employers) {
    const sum = {};
    for (const field of P9_FIELDS) {
      sum[field.key] = 0;
      for (const p9 of employers) {
        sum[field.key] += p9[field.key] || 0;
      }
    }
    return sum;
  }

  /**
   * Prepare the year's return for employment income: taxable income, tax, reliefs, the
   * PAYE already paid and the balance. Also check the result against the P9s.
   *
   * :param employers: One P9 per employer in the year (at least one).
   * :param reliefs: The visitor's own reliefs and deductions (RELIEF_FIELDS keys) and
   *   disabilityCertificate.
   * :param context: employersExpected, how many employers the filer had in the year when
   *   the page knows it, or nothing.
   * :return: The computation, line by line, with findings for the visitor.
   */
  static computeReturn(employers, reliefs = {}, context = {}) {
    if (!employers.length) {
      return { ok: false, reason: "Add the figures from at least one P9 first." };
    }
    const p9 = TaxEngine.totals(employers);
    if (!p9.grossPay) {
      return { ok: false, reason: "The P9 needs its total gross pay (column D)." };
    }
    const own = {
      insurancePremiums: reliefs.insurancePremiums || 0,
      personalPension: reliefs.personalPension || 0,
      mortgageInterest: reliefs.mortgageInterest || 0,
      postRetirementMedical: reliefs.postRetirementMedical || 0,
    };
    const pension = Math.min(p9.pensionContributions + own.personalPension, TaxRules.PENSION_CAP);
    const mortgage = Math.min(p9.mortgageInterest + own.mortgageInterest, TaxRules.MORTGAGE_INTEREST_CAP);
    const medical = Math.min(own.postRetirementMedical, TaxRules.POST_RETIREMENT_MEDICAL_CAP);
    const exempt = reliefs.disabilityCertificate ? Math.min(p9.grossPay, TaxRules.DISABILITY_EXEMPTION) : 0;
    const deductions = pension + p9.housingLevy + p9.shif + mortgage + medical;
    const taxable = Math.max(0, p9.grossPay - exempt - deductions);
    const banded = TaxEngine.bandTax(taxable);
    const insuranceRelief = Math.min(
      p9.insuranceRelief + Math.round(own.insurancePremiums * TaxRules.INSURANCE_RELIEF_RATE),
      TaxRules.INSURANCE_RELIEF_CAP,
    );
    const personalRelief = TaxRules.PERSONAL_RELIEF;
    const taxDue = Math.max(0, banded.tax - personalRelief - insuranceRelief);
    // Payroll works month by month and the return year by year, so a few shillings of
    // rounding is normal. Under KES 50 either way counts as no balance, and the result
    // says so in roundingNote rather than calling the difference nil.
    const exactBalance = taxDue - p9.payeDeducted;
    const balance = Math.abs(exactBalance) < TaxEngine.ROUNDING_LIMIT ? 0 : exactBalance;
    const roundingDifference = exactBalance - balance;

    const lines = [
      { id: "gross", label: "Employment income (P9 column D)", amount: p9.grossPay, rule: null },
    ];
    if (exempt) {
      lines.push({ id: "exempt", label: "Less: disability exemption", amount: -exempt, rule: "disability" });
    }
    lines.push(
      { id: "pension", label: "Less: pension and NSSF (capped at 360,000)", amount: -pension, rule: "pension" },
      { id: "housing_levy", label: "Less: Affordable Housing Levy", amount: -p9.housingLevy, rule: "housing_levy" },
      { id: "shif", label: "Less: SHIF contributions", amount: -p9.shif, rule: "shif" },
    );
    if (mortgage) {
      lines.push({ id: "mortgage", label: "Less: mortgage interest (capped at 360,000)", amount: -mortgage, rule: "mortgage" });
    }
    if (medical) {
      lines.push({ id: "medical", label: "Less: post-retirement medical fund", amount: -medical, rule: "post_retirement_medical" });
    }
    // Taxable income is what the bands (Third Schedule, Head B) are charged on, and tax due
    // is the band tax less the reliefs set off against it (sections 29 to 31), so those
    // lines cite the same rules. Gross pay and PAYE come from the P9; the rules the desk
    // cites do not cover them, so they cite none.
    lines.push(
      { id: "taxable", label: "Taxable income", amount: taxable, rule: "bands", total: true },
      { id: "tax", label: "Tax on taxable income (PAYE bands)", amount: banded.tax, rule: "bands" },
      { id: "personal_relief", label: "Less: personal relief (once a year)", amount: -personalRelief, rule: "personal_relief" },
      { id: "insurance_relief", label: "Less: insurance relief (15%, capped at 60,000)", amount: -insuranceRelief, rule: "insurance_relief" },
      { id: "tax_due", label: "Tax due for 2026", amount: taxDue, rule: "personal_relief", total: true },
      { id: "paye", label: "Less: PAYE already deducted (P9 column O)", amount: -p9.payeDeducted, rule: null },
      { id: "balance", label: balance > 0 ? "Tax to pay by 30 April 2027" : balance < 0 ? "Refund due to you" : "Balance", amount: Math.abs(balance), rule: "deadline", total: true },
    );
    const twoJobs = TaxEngine.twoJobs(employers, p9, { tax: banded.tax, taxDue });

    return {
      ok: true,
      year: TaxRules.YEAR,
      employers: employers.length,
      taxable,
      tax: banded.tax,
      bands: banded.lines,
      personalRelief,
      insuranceRelief,
      taxDue,
      payeDeducted: p9.payeDeducted,
      balance,
      roundingDifference,
      roundingNote: TaxEngine.roundingNote(roundingDifference),
      outcome: balance > 0 ? "tax_to_pay" : balance < 0 ? "refund_due" : "nil_balance",
      lines,
      twoJobs,
      findings: TaxEngine.findings(employers, p9, { taxable, tax: banded.tax, insuranceRelief, own, pension, balance, roundingDifference, twoJobs, employersExpected: context.employersExpected || null }),
    };
  }

  /**
   * Split what two or more jobs leave to pay into its two causes, worked out from the
   * P9s. Each employer's payroll treats its job as the filer's only one: it gives the
   * year's personal relief, and it taxes its pay from the 10% band up. On the return the
   * pay is added together, so relief is given once and part of the pay falls in the
   * higher bands.
   *
   * :param employers: The P9s.
   * :param p9: Their totals.
   * :param computed: The desk's tax on taxable income (tax) and tax due (taxDue).
   * :return: extraPersonalRelief (relief the employers gave beyond the year's), bandEffect
   *   (the desk's band tax less the tax the employers charged, P9 column L), other (the
   *   rest, such as reliefs added on the desk or payroll rounding) and total (tax due less
   *   PAYE, before the rounding limit), which the three add up to. Null with fewer than
   *   two P9s that have pay, or when one lacks its tax charged (column L).
   */
  static twoJobs(employers, p9, computed) {
    const paid = employers.filter((entry) => entry.grossPay > 0);
    if (paid.length < 2 || paid.some((entry) => !entry.taxCharged)) {
      return null;
    }
    const extraPersonalRelief = p9.personalRelief - TaxRules.PERSONAL_RELIEF;
    const bandEffect = computed.tax - p9.taxCharged;
    const total = computed.taxDue - p9.payeDeducted;
    return {
      employers: paid.length,
      reliefGivers: paid.filter((entry) => entry.personalRelief > 0).length,
      extraPersonalRelief,
      bandEffect,
      other: total - extraPersonalRelief - bandEffect,
      total,
    };
  }

  /**
   * Say, in one plain line, that tax due and PAYE differ by a little payroll rounding
   * that the desk leaves out of the balance. KRA publishes no small-balance rule the desk
   * can cite, so the line only says what iTax may show.
   *
   * :param difference: Tax due less PAYE, when it is under the limit; 0 when they match.
   * :return: The line, or null when tax due and PAYE match exactly.
   */
  static roundingNote(difference) {
    if (!difference) {
      return null;
    }
    const amount = `KES ${Math.abs(difference).toLocaleString("en-KE")}`;
    const itax = difference > 0
      ? `iTax may still show ${amount} to pay; if it does, pay what iTax shows.`
      : `iTax may still show ${amount} as overpaid.`;
    return `Tax due and PAYE differ by ${amount}: monthly payroll rounding, under the desk's KES ${TaxEngine.ROUNDING_LIMIT} limit, so no balance is shown. ${itax}`;
  }

  /**
   * Explain, in plain words, what the visitor should know about their numbers: what two
   * jobs left to pay and why, a P9 that may be missing, reliefs they could add, and P9s
   * that disagree with the rules.
   *
   * :param employers: The P9s.
   * :param p9: Their totals.
   * :param computed: The desk's own figures, with twoJobs and employersExpected.
   * :return: Findings, each with a kind (money, check or info) and a message.
   */
  static findings(employers, p9, computed) {
    const findings = [];
    const money = (n) => `KES ${Math.round(n).toLocaleString("en-KE")}`;
    const withPay = employers.filter((entry) => entry.grossPay > 0).length;
    if (computed.employersExpected && withPay < computed.employersExpected) {
      findings.push({
        kind: "check",
        message: `The desk has P9 figures from ${withPay} of your ${computed.employersExpected} employers in 2026. Add the missing P9: two jobs often leave tax to pay.`,
      });
    } else if (!computed.employersExpected && withPay === 1) {
      findings.push({
        kind: "info",
        message: "If you had another job in 2026, add its P9: two jobs often leave tax to pay.",
      });
    }
    const split = computed.twoJobs;
    if (split && (split.extraPersonalRelief > 0 || split.bandEffect > 0)) {
      const parts = [];
      if (split.extraPersonalRelief > 0) {
        const who = split.reliefGivers === split.employers ? "each" : `${split.reliefGivers} of them`;
        parts.push(`${who} gave personal relief, which you get once a year (${money(split.extraPersonalRelief)} more than allowed)`);
      }
      if (split.bandEffect > 0) {
        parts.push(`each started at the 10% band, though your combined pay puts part of it in the higher bands (${money(split.bandEffect)} more)`);
      }
      const shown = Math.max(0, split.extraPersonalRelief) + Math.max(0, split.bandEffect);
      const rest = split.total - shown;
      const owed = !rest && computed.balance > 0 && computed.balance === split.total;
      let message = `Each employer taxed you as if it were your only job: ${parts.join(", and ")}. Together that is ${owed ? `the ${money(shown)} you still owe` : money(shown)}.`;
      if (rest) {
        message += ` Everything else on this desk, such as reliefs you added or payroll rounding, ${rest < 0 ? "takes off" : "adds"} ${money(Math.abs(rest))}.`;
      }
      findings.push({ kind: "money", message });
    } else if (!split && withPay > 1 && p9.personalRelief > TaxRules.PERSONAL_RELIEF) {
      // Without each P9's tax charged (column L), only the relief part can be worked out.
      findings.push({
        kind: "money",
        message: `Your employers gave personal relief ${withPay} times (${money(p9.personalRelief)} in total), but you get it once a year (${money(TaxRules.PERSONAL_RELIEF)}): ${money(p9.personalRelief - TaxRules.PERSONAL_RELIEF)} more than allowed. Each employer also taxed its pay from the 10% band up; add each P9's tax charged (column L) to see how much that adds.`,
      });
    }
    if (!computed.own.insurancePremiums && !p9.insuranceRelief) {
      findings.push({
        kind: "info",
        message: "If you paid life, education or health insurance premiums yourself in 2026, 15% of them comes off your tax, up to KES 60,000. Add them under Reliefs, with the insurer's certificate.",
      });
    }
    if (p9.pensionContributions > TaxRules.PENSION_CAP) {
      findings.push({
        kind: "check",
        message: `Your P9 shows ${money(p9.pensionContributions)} of pension contributions, but only ${money(TaxRules.PENSION_CAP)} a year is deductible.`,
      });
    }
    if (p9.chargeablePay && Math.abs(p9.chargeablePay - computed.taxable) > 100 && employers.length === 1) {
      findings.push({
        kind: "check",
        message: `Your P9's chargeable pay (column K) is ${money(p9.chargeablePay)}, but the 2026 rules give ${money(computed.taxable)}. Ask your payroll team which deductions they applied before you file.`,
      });
    }
    if (p9.taxCharged && Math.abs(p9.taxCharged - computed.tax) > 100 && employers.length === 1) {
      findings.push({
        kind: "check",
        message: `Your P9's tax charged (column L) is ${money(p9.taxCharged)}; the 2026 bands give ${money(computed.tax)} on the desk's taxable income.`,
      });
    }
    if (computed.balance === 0 && computed.roundingDifference) {
      findings.push({
        kind: "info",
        message: `Apart from ${money(Math.abs(computed.roundingDifference))} of monthly payroll rounding, your PAYE matches the tax due, so the desk shows no balance. You still have to file the return by 30 April 2027.`,
      });
    } else if (computed.balance === 0) {
      findings.push({
        kind: "info",
        message: "Your PAYE matches the tax due, so you neither owe nor get a refund. You still have to file the return by 30 April 2027.",
      });
    } else if (computed.balance > 0) {
      findings.push({
        kind: "money",
        message: `Pay ${money(computed.balance)} by 30 April 2027 to avoid the 5% late-payment penalty and 1% interest a month. iTax gives you a payment slip when you file.`,
      });
    } else if (computed.balance < 0) {
      findings.push({
        kind: "money",
        message: `You overpaid by ${money(-computed.balance)}. iTax shows it as a refund due; KRA checks refund claims before paying them, so keep your P9 and certificates.`,
      });
    }
    return findings;
  }

  /**
   * Monthly PAYE and net pay for one salary, as payroll works it out in 2026. Other
   * agentic websites can ask for this through the bridge.
   *
   * :param input: grossMonthly, and optional pensionMonthly (beyond NSSF),
   *   insurancePremiumsMonthly and mortgageInterestMonthly.
   * :return: The deductions, the PAYE and the net pay.
   */
  static monthlyPaye(input) {
    const gross = TaxEngine.shillings(input.grossMonthly);
    if (!gross) {
      return { ok: false, reason: "Give the gross monthly pay in shillings." };
    }
    const nssf = Math.round(0.06 * Math.min(gross, 108000));
    const housingLevy = Math.round(gross * 0.015);
    const shif = Math.max(300, Math.round(gross * 0.0275));
    const pension = Math.min(nssf + (TaxEngine.shillings(input.pensionMonthly) || 0), TaxRules.PENSION_CAP / 12);
    const mortgage = Math.min(TaxEngine.shillings(input.mortgageInterestMonthly) || 0, TaxRules.MORTGAGE_INTEREST_CAP / 12);
    const taxable = Math.max(0, gross - pension - housingLevy - shif - mortgage);
    const yearly = TaxEngine.bandTax(taxable * 12);
    const tax = Math.round(yearly.tax / 12);
    const insuranceRelief = Math.min(
      Math.round((TaxEngine.shillings(input.insurancePremiumsMonthly) || 0) * TaxRules.INSURANCE_RELIEF_RATE),
      TaxRules.INSURANCE_RELIEF_CAP / 12,
    );
    const paye = Math.max(0, tax - TaxRules.PERSONAL_RELIEF / 12 - insuranceRelief);
    const otherPension = pension - nssf;
    const net = gross - nssf - otherPension - housingLevy - shif - paye;
    return {
      ok: true,
      year: TaxRules.YEAR,
      grossMonthly: gross,
      deductions: { nssf, otherPension, housingLevy, shif, paye },
      taxableMonthly: taxable,
      taxBeforeReliefs: tax,
      personalRelief: TaxRules.PERSONAL_RELIEF / 12,
      insuranceRelief,
      netMonthly: net,
      note: "NSSF at 6% up to KES 108,000 (rates from February 2026). Payroll may round differently by a few shillings.",
    };
  }
}
