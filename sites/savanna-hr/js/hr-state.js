// The HR portal's state and operations, with no DOM, so the page, the site actions, the
// action bridge and the tests share one set of rules. An operation either changes the
// state and returns what it did, or refuses with {ok: false, reason} and changes nothing.
import { Payroll } from "./payroll.js";
import { Staff } from "./staff.js";

export class HrState {
  constructor(storage = null) {
    this.storage = storage;
    this.listeners = [];
    this.persona = "wanjiru";
    this.codesShown = [];
    this.restore();
  }

  onChange(listener) {
    this.listeners.push(listener);
  }

  changed() {
    this.storage?.setItem("savanna-hr", JSON.stringify({ persona: this.persona, codesShown: this.codesShown }));
    for (const listener of this.listeners) {
      listener(this);
    }
  }

  restore() {
    try {
      const kept = JSON.parse(this.storage?.getItem("savanna-hr") || "null");
      if (kept && Staff.byId(kept.persona)) {
        this.persona = kept.persona;
        this.codesShown = Array.isArray(kept.codesShown) ? kept.codesShown.filter((id) => Staff.byId(id)) : [];
      }
    } catch {
      this.persona = "wanjiru";
    }
  }

  /** The signed-in (demo) person. */
  me() {
    return Staff.byId(this.persona);
  }

  /**
   * Switch the demo sign-in to another person.
   *
   * :param id: The staff member's id.
   * :return: Who is signed in now, or a refusal.
   */
  switchPersona(id) {
    if (!Staff.byId(id)) {
      return { ok: false, reason: `There is no staff member "${id}".` };
    }
    this.persona = id;
    this.changed();
    return { ok: true, signedInAs: this.me().jobTitle };
  }

  /**
   * What the portal shows, for the agents. It names no one: it gives the signed-in
   * person's role and pay, and for HR officers a summary of the staff. It never contains
   * share codes.
   *
   * :return: The portal's state.
   */
  summary() {
    const me = this.me();
    const slips = Payroll.payslips(me);
    const p9 = Payroll.p9(me, Staff.EMPLOYER);
    const state = {
      employer: Staff.EMPLOYER,
      payrollYear: Payroll.YEAR,
      signedInAs: { role: me.role === "hr_officer" ? "HR officer" : "employee", jobTitle: me.jobTitle, department: me.department, staffNo: me.staffNo },
      myPay: {
        grossMonthly: me.grossMonthly,
        latestPayslip: slips[slips.length - 1],
        yearToDate: { gross: p9.grossPay, paye: p9.payeDeducted, net: slips.reduce((sum, slip) => sum + slip.net, 0) },
        leaveDaysLeft: me.leaveDays,
      },
      p9: {
        year: Payroll.YEAR,
        status: "ready",
        shareCodeShownOnPage: this.codesShown.includes(me.id),
        how: "The employee makes a one-time P9 share code on this page and types it into their tax site's import box. The code never goes in a chat.",
      },
      taxSite: { name: "Ushuru Desk", link: "https://ushuru-desk.vercel.app/" },
      notSupported: [
        "Changing salary, bank details or tax deductions: contact HR in person",
        "Approving leave or payroll: this demo portal only shows them",
        "Filing a tax return: the employee files on iTax, with help from a tax site such as Ushuru Desk",
      ],
    };
    if (me.role === "hr_officer") {
      state.staff = Staff.PEOPLE.map((person) => ({
        jobTitle: person.jobTitle,
        department: person.department,
        p9Status: "ready",
        shareCodeMade: this.codesShown.includes(person.id),
      }));
    }
    return state;
  }

  /**
   * Show the signed-in employee their one-time P9 share code on the page.
   *
   * :return: What happened, never the code itself, or a refusal.
   */
  createShareCode() {
    const me = this.me();
    if (me.role === "hr_officer") {
      return { ok: false, reason: "Only an employee can make a share code for their own P9. As an HR officer, switch to an employee in 'Signed in as' to try it." };
    }
    if (!this.codesShown.includes(me.id)) {
      this.codesShown.push(me.id);
    }
    this.changed();
    return {
      ok: true,
      year: Payroll.YEAR,
      where: "The code is on the page under 'P9 for 2026'. Copy it into the tax site's 'Import from your employer' box, not into a chat.",
    };
  }

  /**
   * The P9 a share code unlocks, for the action bridge.
   *
   * :param code: The share code, from private context.
   * :return: The P9 totals, or a refusal.
   */
  static p9ForCode(code) {
    const person = Staff.byShareCode(code);
    if (!person) {
      return { ok: false, reason: "No valid P9 share code reached Savanna Logistics HR. The employee makes one on the HR portal and types it into their tax site's import box." };
    }
    return { ok: true, p9: Payroll.p9(person, Staff.EMPLOYER) };
  }
}
