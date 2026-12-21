// Savanna Logistics' staff for the demo. Every person, number and code here is made up,
// and the page says so.
//
// P9 share codes: a real HR system would issue a random one-time code from its server and
// expire it. This demo has no server, and the action bridge runs in a frame whose storage
// is kept apart from this page, so each sample employee has one fixed code that both the
// page and the bridge know.

export class Staff {
  static EMPLOYER = "Savanna Logistics Ltd (sample)";

  static PEOPLE = [
    {
      id: "wanjiru",
      name: "Wanjiru A.",
      role: "employee",
      jobTitle: "Operations Manager",
      staffNo: "SL-0142",
      department: "Operations",
      grossMonthly: 185000,
      pensionMonthly: 9000,
      leaveDays: 9,
      shareCode: "SAV-7Q4M-K2WN",
    },
    {
      id: "brian",
      name: "Brian O.",
      role: "employee",
      jobTitle: "Fleet Supervisor",
      staffNo: "SL-0217",
      department: "Fleet",
      grossMonthly: 120000,
      pensionMonthly: 0,
      leaveDays: 14,
      shareCode: "SAV-3HBR-9XTA",
    },
    {
      id: "grace",
      name: "Grace N.",
      role: "hr_officer",
      jobTitle: "HR Officer",
      staffNo: "SL-0031",
      department: "Human Resources",
      grossMonthly: 98000,
      pensionMonthly: 4000,
      leaveDays: 6,
      shareCode: "SAV-5GRC-M8PL",
    },
  ];

  /**
   * Find a staff member.
   *
   * :param id: The staff member's id.
   * :return: The record, or null.
   */
  static byId(id) {
    return Staff.PEOPLE.find((person) => person.id === id) || null;
  }

  /**
   * Find the staff member a share code belongs to. Spaces and case do not matter.
   *
   * :param code: A share code as typed.
   * :return: The record, or null.
   */
  static byShareCode(code) {
    if (typeof code !== "string") {
      return null;
    }
    const clean = code.trim().toUpperCase().replace(/\s+/g, "");
    return Staff.PEOPLE.find((person) => person.shareCode === clean) || null;
  }
}
