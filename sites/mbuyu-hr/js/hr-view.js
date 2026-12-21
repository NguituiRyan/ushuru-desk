// Draws the HR portal from HrState and wires the page's own controls. The assistant and
// the controls call the same HrState methods.
import { Payroll } from "./payroll.js";
import { Staff } from "./staff.js";

const money = (n) => Math.round(n).toLocaleString("en-KE");

export class HrView {
  constructor(state, doc = document) {
    this.state = state;
    this.doc = doc;
    state.onChange(() => this.render());
    this.wire();
    this.render();
  }

  $(selector) {
    return this.doc.querySelector(selector);
  }

  wire() {
    const select = this.$("#persona");
    for (const person of Staff.PEOPLE) {
      const option = this.doc.createElement("option");
      option.value = person.id;
      option.textContent = `${person.name} · ${person.jobTitle}`;
      select.append(option);
    }
    select.addEventListener("change", () => this.state.switchPersona(select.value));
    // Locally the tax site runs on the dev server next door.
    if (location.hostname === "127.0.0.1" || location.hostname === "localhost") {
      this.$("#ushuru-link").href = "http://127.0.0.1:8090/#desk";
    }
    this.$("#make-code").addEventListener("click", () => this.state.createShareCode());
    this.$("#copy-code").addEventListener("click", async () => {
      const code = this.$("#share-code").textContent;
      try {
        await navigator.clipboard.writeText(code);
        this.$("#copy-code").textContent = "Copied";
      } catch {
        this.$("#copy-code").textContent = "Select and copy it";
      }
      setTimeout(() => { this.$("#copy-code").textContent = "Copy code"; }, 2000);
    });
  }

  render() {
    const me = this.state.me();
    this.$("#persona").value = me.id;
    this.$("#me-name").textContent = me.name.split(" ")[0];
    this.$("#me-role").textContent = `${me.jobTitle}, ${me.department} · Staff no. ${me.staffNo}`;
    const slips = Payroll.payslips(me);
    const latest = slips[slips.length - 1];
    this.$("#stat-gross").textContent = `KES ${money(me.grossMonthly)}`;
    this.$("#stat-net").textContent = `KES ${money(latest.net)}`;
    this.$("#stat-leave").textContent = `${me.leaveDays} days`;
    const isHr = me.role === "hr_officer";
    this.$("#hr-view").hidden = !isHr;
    this.renderP9(me, isHr);
    this.renderPayslips(slips);
    if (isHr) {
      this.renderStaff();
    }
  }

  renderP9(me, isHr) {
    const p9 = Payroll.p9(me, Staff.EMPLOYER);
    const rows = [
      ["D", "Total gross pay", p9.grossPay],
      ["E", "Pension and NSSF", p9.pensionContributions],
      ["F", "Affordable Housing Levy", p9.housingLevy],
      ["G", "SHIF", p9.shif],
      ["K", "Chargeable pay", p9.chargeablePay],
      ["L", "Tax charged", p9.taxCharged],
      ["M", "Personal relief", p9.personalRelief],
      ["O", "PAYE deducted", p9.payeDeducted],
    ];
    const body = this.$("#p9-table tbody");
    body.replaceChildren(...rows.map(([column, label, amount]) => {
      const row = this.doc.createElement("tr");
      const head = this.doc.createElement("th");
      head.scope = "row";
      head.textContent = `${column} · ${label}`;
      const cell = this.doc.createElement("td");
      cell.textContent = money(amount);
      row.append(head, cell);
      return row;
    }));
    const shown = this.state.codesShown.includes(me.id);
    this.$("#make-code").hidden = shown || isHr;
    this.$("#hr-note").hidden = !isHr;
    this.$("#share-box").hidden = !shown || isHr;
    this.$("#share-code").textContent = shown ? me.shareCode : "";
  }

  renderPayslips(slips) {
    const body = this.$("#payslips tbody");
    body.replaceChildren(...slips.map((slip) => {
      const row = this.doc.createElement("tr");
      const cells = [slip.month, slip.gross, slip.nssf + slip.ownPension, slip.housingLevy, slip.shif, slip.paye, slip.net];
      cells.forEach((value, index) => {
        const cell = this.doc.createElement(index ? "td" : "th");
        if (!index) {
          cell.scope = "row";
        }
        cell.textContent = index ? money(value) : value;
        row.append(cell);
      });
      return row;
    }));
  }

  renderStaff() {
    const body = this.$("#staff tbody");
    body.replaceChildren(...Staff.PEOPLE.map((person) => {
      const row = this.doc.createElement("tr");
      const made = this.state.codesShown.includes(person.id);
      for (const value of [person.name, person.jobTitle, `KES ${money(person.grossMonthly)}`, "Ready", made ? "Made" : "Not yet"]) {
        const cell = this.doc.createElement("td");
        cell.textContent = value;
        row.append(cell);
      }
      return row;
    }));
  }

  /** Briefly highlight a part of the page the assistant changed. */
  highlight(selector) {
    const element = this.$(selector);
    element?.classList.remove("flash");
    void element?.offsetWidth;
    element?.classList.add("flash");
    element?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }
}
