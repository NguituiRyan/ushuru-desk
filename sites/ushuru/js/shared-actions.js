// The two read-only actions that need no page: the page's site actions and the action
// bridge both register these, under the same names and inputs. Nothing here touches the
// DOM, so the bridge frame can load it.
import { TaxEngine } from "./tax-engine.js";
import { TaxRules } from "./tax-rules.js";

const AMOUNT = (description) => ({
  type: "number",
  minimum: 0,
  maximum: 1000000000,
  description,
});

export class SharedActions {
  static rules() {
    return {
      name: "get_tax_rules",
      description: "Read the 2026 Kenyan tax rules for employment income that the desk uses: PAYE bands, personal relief, insurance relief, pension, housing levy, SHIF, mortgage interest, post-retirement medical fund, disability exemption, the filing deadline and penalties, each with its legal basis and a source link. Changes nothing. Use it to explain a rule; never quote a rate from memory.",
      effect: "read",
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: () => ({ year: TaxRules.YEAR, rules: TaxRules.CATALOG }),
    };
  }

  static paye() {
    return {
      name: "compute_paye",
      description: "Work out one month's PAYE and net pay in Kenya for 2026 from a gross monthly salary, with NSSF, housing levy, SHIF, personal relief and optional pension, insurance premiums and mortgage interest. Uses Ushuru Desk's tested code. Changes nothing. Returns each deduction, the PAYE and the net pay.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["grossMonthly"],
        properties: {
          grossMonthly: AMOUNT("Gross monthly pay in KES."),
          pensionMonthly: AMOUNT("Monthly pension contributions beyond NSSF, in KES. Optional."),
          insurancePremiumsMonthly: AMOUNT("Monthly qualifying insurance premiums in KES. Optional."),
          mortgageInterestMonthly: AMOUNT("Monthly owner-occupied mortgage interest in KES. Optional."),
        },
      },
      execute: (args) => TaxEngine.monthlyPaye(args),
    };
  }
}
