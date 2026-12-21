// Savanna Logistics' payroll for 2026: each month's payslip and the year's P9, worked out
// the way a Kenyan payroll system does it. Every person here is made up.
//
// Monthly deductions: NSSF at 6% of pay up to the upper limit (KES 72,000 in January,
// 108,000 from February 2026), the employee's own pension on top (pension and NSSF
// together deductible up to 30,000 a month), Affordable Housing Levy 1.5%, SHIF 2.75%
// (at least 300), then PAYE on the annual bands, less personal relief of 2,400.

export class Payroll {
  static YEAR = 2026;
  static MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  /** Annual PAYE bands for 2026: upper limit and rate. The last band has no top. */
  static BANDS = [
    { upTo: 288000, rate: 0.10 },
    { upTo: 388000, rate: 0.25 },
    { upTo: 6000000, rate: 0.30 },
    { upTo: 9600000, rate: 0.325 },
    { upTo: null, rate: 0.35 },
  ];

  static PERSONAL_RELIEF_MONTHLY = 2400;
  static PENSION_CAP_MONTHLY = 30000;

  /**
   * Tax on a yearly chargeable pay, band by band.
   *
   * :param yearly: Chargeable pay for a year.
   * :return: The tax, unrounded.
   */
  static bandTax(yearly) {
    let lower = 0;
    let tax = 0;
    for (const band of Payroll.BANDS) {
      if (yearly <= lower) {
        break;
      }
      const top = band.upTo === null ? yearly : Math.min(yearly, band.upTo);
      tax += (top - lower) * band.rate;
      lower = band.upTo === null ? yearly : band.upTo;
    }
    return tax;
  }

  /**
   * One month's payslip.
   *
   * :param employee: A staff record with grossMonthly and pensionMonthly.
   * :param month: 1 to 12.
   * :return: The payslip's lines.
   */
  static payslip(employee, month) {
    const gross = employee.grossMonthly;
    const upper = month === 1 ? 72000 : 108000;
    const nssf = Math.round(0.06 * Math.min(gross, upper));
    const ownPension = employee.pensionMonthly || 0;
    const pension = Math.min(nssf + ownPension, Payroll.PENSION_CAP_MONTHLY);
    const housingLevy = Math.round(gross * 0.015);
    const shif = Math.max(300, Math.round(gross * 0.0275));
    const chargeable = gross - pension - housingLevy - shif;
    const taxCharged = Math.round(Math.round(Payroll.bandTax(chargeable * 12)) / 12);
    const paye = Math.max(0, taxCharged - Payroll.PERSONAL_RELIEF_MONTHLY);
    return {
      month: Payroll.MONTHS[month - 1],
      gross,
      nssf,
      ownPension,
      housingLevy,
      shif,
      chargeable,
      taxCharged,
      personalRelief: Payroll.PERSONAL_RELIEF_MONTHLY,
      paye,
      net: gross - nssf - ownPension - housingLevy - shif - paye,
    };
  }

  /**
   * Every payslip of the year.
   *
   * :param employee: A staff record.
   * :return: Twelve payslips.
   */
  static payslips(employee) {
    return Payroll.MONTHS.map((_, index) => Payroll.payslip(employee, index + 1));
  }

  /**
   * The year's P9 (tax deduction card) totals, in the fields a tax site reads, keyed as
   * Ushuru Desk's P9 import expects. Columns follow KRA's P9A: D gross pay, E pension,
   * F housing levy, G SHIF, I mortgage interest, K chargeable pay, L tax charged,
   * M personal relief, N insurance relief, O PAYE.
   *
   * :param employee: A staff record.
   * :param employer: The employer's name.
   * :return: The P9 totals.
   */
  static p9(employee, employer) {
    const p9 = {
      employer,
      year: Payroll.YEAR,
      months: 12,
      grossPay: 0,
      pensionContributions: 0,
      housingLevy: 0,
      shif: 0,
      mortgageInterest: 0,
      chargeablePay: 0,
      taxCharged: 0,
      personalRelief: 0,
      insuranceRelief: 0,
      payeDeducted: 0,
    };
    for (const slip of Payroll.payslips(employee)) {
      p9.grossPay += slip.gross;
      p9.pensionContributions += Math.min(slip.nssf + slip.ownPension, Payroll.PENSION_CAP_MONTHLY);
      p9.housingLevy += slip.housingLevy;
      p9.shif += slip.shif;
      p9.chargeablePay += slip.chargeable;
      p9.taxCharged += slip.taxCharged;
      p9.personalRelief += slip.personalRelief;
      p9.payeDeducted += slip.paye;
    }
    return p9;
  }
}
