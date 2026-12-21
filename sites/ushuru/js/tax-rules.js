// Kenyan income tax rules for employment income, year of income 2026.
// One place for every number the desk uses, each with its legal basis and a source, so
// the page, the agents and the tests read the same rules. The agents never do tax maths:
// they read these rules and call the site's own functions.
//
// Amounts are whole Kenya shillings (KES) per year unless the name says otherwise.

export class TaxRules {
  /** The year of income these rules cover, and when its return is due. */
  static YEAR = 2026;
  static FILING_OPENS = "2027-01-01";
  static FILING_DEADLINE = "2027-04-30";

  /**
   * Annual PAYE bands for 2026: each band's width and rate. The last band has no top.
   * Monthly: 24,000 at 10%, 8,333 at 25%, 467,667 at 30%, 300,000 at 32.5%, then 35%.
   * The annual table rounds the second band to 100,000.
   */
  static BANDS = [
    { upTo: 288000, rate: 0.10, label: "First KES 288,000" },
    { upTo: 388000, rate: 0.25, label: "Next KES 100,000" },
    { upTo: 6000000, rate: 0.30, label: "Next KES 5,612,000" },
    { upTo: 9600000, rate: 0.325, label: "Next KES 3,600,000" },
    { upTo: null, rate: 0.35, label: "Above KES 9,600,000" },
  ];

  static PERSONAL_RELIEF = 28800;

  static INSURANCE_RELIEF_RATE = 0.15;
  static INSURANCE_RELIEF_CAP = 60000;

  static PENSION_CAP = 360000;
  static MORTGAGE_INTEREST_CAP = 360000;
  static POST_RETIREMENT_MEDICAL_CAP = 180000;
  static DISABILITY_EXEMPTION = 1800000;

  static LATE_FILING_PENALTY_MIN = 2000;
  static LATE_FILING_PENALTY_RATE = 0.05;

  /**
   * Each rule as the page and the agents show it: what it is, the value, the legal
   * basis and where to check it.
   */
  static CATALOG = [
    {
      id: "bands",
      title: "PAYE tax bands",
      value: "10% on the first KES 288,000; 25% on the next 100,000; 30% on the next 5,612,000; 32.5% on the next 3,600,000; 35% above KES 9,600,000 (per year). Unchanged for 2026",
      basis: "Income Tax Act, Third Schedule, Head B, paragraph 1, as substituted by the Finance Act 2023, s.26 (from 1 July 2023)",
      source: "https://www.kra.go.ke/images/publications/PAYE-Brochure-2026.pdf",
    },
    {
      id: "personal_relief",
      title: "Personal relief",
      value: "KES 28,800 a year (2,400 a month) for every resident individual, given once a year however many employers you had",
      basis: "Income Tax Act, sections 29 and 30, and Third Schedule, Head A",
      source: "https://www.kra.go.ke/images/publications/PAYE-Brochure-2026.pdf",
    },
    {
      id: "insurance_relief",
      title: "Insurance relief",
      value: "15% of premiums on life, education (10 years or more) or health policies for you, your spouse or children, up to KES 60,000 a year. SHIF does not count",
      basis: "Income Tax Act, section 31, as amended by the Tax Laws (Amendment) Act 2024, s.11",
      source: "https://www.kra.go.ke/images/publications/PAYE-Brochure-2026.pdf",
    },
    {
      id: "pension",
      title: "Pension contributions",
      value: "Your contributions to a registered pension or provident fund, NSSF included, are deductible up to the lesser of what you paid, 30% of your pensionable pay, or KES 360,000 a year (30,000 a month). NSSF from February 2026: 6% of pay up to KES 108,000, at most 6,480 a month",
      basis: "Income Tax Act, sections 22A and 22B, as amended by the Tax Laws (Amendment) Act 2024 (from 27 December 2024); NSSF Act 2013, Third Schedule",
      source: "https://www.kra.go.ke/news-center/public-notices/2157-amendments-to-paye-computation-pursuant-to-the-tax-laws-amendment-act%2C-2024",
    },
    {
      id: "housing_levy",
      title: "Affordable Housing Levy",
      value: "Your 1.5% housing levy is fully deductible from taxable employment income. The old 15% housing relief no longer applies",
      basis: "Income Tax Act, section 15(2)(ac); section 30A repealed by the Tax Laws (Amendment) Act 2024 (from 27 December 2024)",
      source: "https://www.kra.go.ke/news-center/public-notices/2157-amendments-to-paye-computation-pursuant-to-the-tax-laws-amendment-act%2C-2024",
    },
    {
      id: "shif",
      title: "SHIF contributions",
      value: "Your 2.75% Social Health Insurance Fund contribution (at least KES 300 a month) is fully deductible from taxable employment income",
      basis: "Income Tax Act, section 15(2)(ae), as amended by the Tax Laws (Amendment) Act 2024 (from 27 December 2024)",
      source: "https://www.kra.go.ke/news-center/public-notices/2157-amendments-to-paye-computation-pursuant-to-the-tax-laws-amendment-act%2C-2024",
    },
    {
      id: "mortgage",
      title: "Mortgage interest",
      value: "Interest on a loan from a qualifying lender to buy or build the one home you live in is deductible up to KES 360,000 a year (30,000 a month)",
      basis: "Income Tax Act, section 15(3)(b), as amended by the Tax Laws (Amendment) Act 2024 (from 27 December 2024)",
      source: "https://www.kra.go.ke/news-center/public-notices/2157-amendments-to-paye-computation-pursuant-to-the-tax-laws-amendment-act%2C-2024",
    },
    {
      id: "post_retirement_medical",
      title: "Post-retirement medical fund",
      value: "Contributions to a registered post-retirement medical fund are deductible up to KES 15,000 a month (180,000 a year)",
      basis: "Income Tax Act, section 15(2)(ad), as amended by the Tax Laws (Amendment) Act 2024 (from 27 December 2024)",
      source: "https://www.kra.go.ke/news-center/public-notices/2157-amendments-to-paye-computation-pursuant-to-the-tax-laws-amendment-act%2C-2024",
    },
    {
      id: "disability",
      title: "Disability exemption",
      value: "With a KRA exemption certificate, the first KES 150,000 a month (1,800,000 a year) of employment income is exempt",
      basis: "Income Tax Act, First Schedule, with the KRA disability exemption certificate (now under the Persons with Disabilities Act 2025)",
      source: "https://www.kra.go.ke/individual/filing-paying/types-of-taxes/individual-income-tax",
    },
    {
      id: "deadline",
      title: "Deadline and penalties",
      value: "New for 2026 returns: file between 1 January and 30 April 2027, two months earlier than the old 30 June date. Any tax still owed is due on 30 April too. Filing late costs the higher of KES 2,000 or 5% of the tax still owed; paying late adds a 5% penalty and 1% interest a month",
      basis: "Income Tax Act, section 52B(1)(a), as substituted by the Finance Act 2026, s.18 (from 1 January 2027), and section 92A; Tax Procedures Act, sections 83, 83A and 38",
      source: "https://www.kra.go.ke/finance-act-2026-what-it-means-for-you",
    },
  ];
}
