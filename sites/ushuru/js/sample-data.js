// Synthetic P9s for the demo. Every person, employer and PIN here is made up, and the
// page labels them as samples. Each P9 is built the way a payroll system builds one:
// month by month, with that employer treating the job as the person's only job.
import { TaxEngine } from "./tax-engine.js";

/**
 * Build a P9 for a salary paid for some months of 2026, as the employer's payroll
 * would: monthly NSSF, levy, SHIF, PAYE bands and personal relief.
 *
 * :param employer: The employer's name.
 * :param employerPin: A made-up employer PIN.
 * :param months: The months worked, 1 to 12.
 * :param grossMonthly: The monthly gross pay.
 * :param pensionMonthly: Monthly pension contributions beyond NSSF.
 * :return: A P9 with yearly totals.
 */
function payrollP9(employer, employerPin, months, grossMonthly, pensionMonthly = 0) {
  const p9 = {
    employer,
    employerPin,
    months: months.length,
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
  for (const month of months) {
    // NSSF's upper limit was KES 72,000 until January 2026 and KES 108,000 from February.
    const upper = month === 1 ? 72000 : 108000;
    const nssf = Math.round(0.06 * Math.min(grossMonthly, upper));
    const pay = TaxEngine.monthlyPaye({ grossMonthly, pensionMonthly });
    const pension = Math.min(nssf + pensionMonthly, 30000);
    const chargeable = grossMonthly - pension - pay.deductions.housingLevy - pay.deductions.shif;
    const tax = Math.round(TaxEngine.bandTax(chargeable * 12).tax / 12);
    p9.grossPay += grossMonthly;
    p9.pensionContributions += pension;
    p9.housingLevy += pay.deductions.housingLevy;
    p9.shif += pay.deductions.shif;
    p9.chargeablePay += chargeable;
    p9.taxCharged += tax;
    p9.personalRelief += 2400;
    p9.payeDeducted += Math.max(0, tax - 2400);
  }
  return p9;
}

const ALL_YEAR = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

export class SampleData {
  /**
   * The demo filers. Each has one or more P9s and a short story the page shows.
   */
  static FILERS = [
    {
      id: "wanjiru",
      name: "Wanjiru A. (sample)",
      pin: "A000000001Z",
      story: "One job all year at Mbuyu Freight. Pays her own life insurance outside payroll.",
      employers: [payrollP9("Mbuyu Freight Ltd (fictional)", "P000000001S", ALL_YEAR, 185000, 9000)],
    },
    {
      id: "brian",
      name: "Brian O. (sample)",
      pin: "A000000002Z",
      story: "A full-time job plus part-time lecturing. Both employers taxed him as if each job were his only one.",
      employers: [
        payrollP9("Mbuyu Freight Ltd (fictional)", "P000000001S", ALL_YEAR, 120000),
        payrollP9("Jacaranda Polytechnic (fictional)", "P000000002J", ALL_YEAR, 35000),
      ],
    },
  ];

  /**
   * Find a sample filer.
   *
   * :param id: The filer's id.
   * :return: A copy of the filer, or null.
   */
  static filer(id) {
    const found = SampleData.FILERS.find((filer) => filer.id === id);
    return found ? structuredClone(found) : null;
  }
}
