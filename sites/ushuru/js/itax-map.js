// Where each worksheet figure goes on iTax, for a resident individual with employment
// income only. The desk never logs in to iTax: this is the visitor's own checklist.
//
// Section letters follow KRA's guides for the resident individual return (IT1): A basic
// information, F employment income, J mortgage, M PAYE deducted, T tax computation. Since
// January 2026 iTax pre-fills the "ITR for Employment Income Only" return from employers'
// PAYE returns, and its fields are locked; a filer who must correct a figure files the
// Excel IT1 instead. See research/kenya-tax-2026.md, sections 12 to 14.
import { TaxRules } from "./tax-rules.js";

export class ItaxMap {
  /**
   * The filing steps and the field-by-field values for one computed return.
   *
   * :param result: A computed return from TaxEngine.computeReturn.
   * :param employers: How many P9s it has.
   * :return: Steps, fields and the outcome.
   */
  static forReturn(result, employers) {
    const money = (n) => `KES ${Math.round(n).toLocaleString("en-KE")}`;
    const line = (id) => result.lines.find((entry) => entry.id === id);
    const amount = (id) => Math.abs(line(id)?.amount || 0);
    const deductions = ["pension", "housing_levy", "shif", "mortgage", "medical", "exempt"].reduce((sum, id) => sum + amount(id), 0);
    const plural = employers > 1 ? "s" : "";
    const fields = [
      { section: "A · Basic information", field: "Return period", value: `01/01/${TaxRules.YEAR} to 31/12/${TaxRules.YEAR}` },
      { section: "A · Basic information", field: "Do you have an insurance policy? (Yes adds the insurance relief details)", value: result.insuranceRelief ? "Yes" : "No" },
      { section: "A · Basic information", field: "Do you have a mortgage? (Yes opens section J)", value: amount("mortgage") ? "Yes" : "No" },
      { section: "F · Employment income", field: `Gross pay from ${employers} employer${plural} (P9 column D)`, value: money(amount("gross")) },
      { section: "M · PAYE deducted", field: `PAYE deducted by ${employers} employer${plural} (P9 column O)`, value: money(result.payeDeducted) },
      { section: "T · Tax computation", field: "Allowable deductions: pension and NSSF, housing levy, SHIF, mortgage, medical fund", value: money(deductions) },
      { section: "T · Tax computation", field: "Taxable income", value: money(result.taxable) },
      { section: "T · Tax computation", field: "Personal relief (once a year)", value: money(result.personalRelief) },
      { section: "Insurance relief details", field: "Insurance relief (15% of premiums, capped at 60,000)", value: money(result.insuranceRelief) },
      { section: "T · Tax computation", field: "Tax due after reliefs", value: money(result.taxDue) },
      { section: "T · Tax computation", field: result.balance > 0 ? "Tax payable" : result.balance < 0 ? "Tax refund due" : "Balance", value: money(Math.abs(result.balance)) },
    ];
    const steps = [
      "Log in to iTax or eCitizen yourself with your KRA PIN. Never share your password, including with this desk.",
      `Open the ${TaxRules.YEAR} employment-income return: Returns, File Return, Income Tax - Resident Individual, "ITR for Employment Income Only". KRA pre-fills it from your employers' PAYE returns.`,
      "Compare what iTax shows with the figures below. That return's fields are locked: if an employer's figures are wrong, file the Excel IT1 return instead and enter the figures from your P9.",
      "In Basic information, answer Yes to the insurance question if you are adding a policy, and to the mortgage question if you have one.",
      "Add each insurance policy that payroll did not already relieve: insurer, policy number and premiums paid. Keep the insurer's certificate.",
      "Check the tax computation: tax due, PAYE deducted and the balance should match this desk. Then submit and download the acknowledgement receipt.",
      `If tax is payable, generate the payment slip and pay by 30 April ${TaxRules.YEAR + 1}.`,
    ];
    return {
      outcome: result.outcome,
      balance: result.balance,
      ...(result.roundingNote ? { roundingNote: result.roundingNote } : {}),
      deadline: TaxRules.FILING_DEADLINE,
      steps,
      fields,
      caution: "KRA can rename or re-letter iTax sections. Match the meaning of each field, not only its name.",
    };
  }
}
