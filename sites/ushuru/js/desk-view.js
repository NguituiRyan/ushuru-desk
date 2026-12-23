// Draws the desk from DeskState and wires the page's own controls to the same operations
// the assistant's site actions call.
import { P9_FIELDS, RELIEF_FIELDS } from "./tax-engine.js";
import { TaxRules } from "./tax-rules.js";

const money = (n) => `KES ${Math.round(n).toLocaleString("en-KE")}`;

export class DeskView {
  /**
   * :param state: The DeskState to show.
   * :param root: The document.
   */
  constructor(state, root = document) {
    this.state = state;
    this.doc = root;
    this.renderedCount = -1;
    this.flash = new Set();
  }

  start() {
    const doc = this.doc;
    doc.querySelectorAll("[data-sample]").forEach((button) => {
      button.addEventListener("click", () => {
        if (this.keepsFinalPack("Load this sample")) {
          return;
        }
        this.state.loadSample(button.dataset.sample, { replaceFinal: true });
      });
    });
    doc.querySelector("#new-desk").addEventListener("click", () => {
      if (this.keepsFinalPack("Start over")) {
        return;
      }
      this.state.reset();
      this.state.changed();
    });
    doc.querySelector("#add-employer").addEventListener("click", () => {
      const slot = this.state.employers.length + 1;
      const result = this.state.fillP9({ slot, employer: `Employer ${slot}` });
      if (!result.ok) {
        this.status(result.reason);
      }
    });
    doc.querySelector("#share-code").addEventListener("input", (event) => {
      this.state.employerLink.shareCode = event.target.value.trim().toUpperCase();
    });
    doc.querySelector("#employer-site").addEventListener("change", (event) => {
      this.state.employerLink.site = event.target.value;
    });
    doc.querySelector("#finalise").addEventListener("click", () => this.confirmFinalise());
    doc.querySelector("#print").addEventListener("click", () => window.print());
    this.buildReliefs();
    this.buildRules();
    this.state.onChange(() => this.render());
    this.render();
  }

  /**
   * Ask before a page button clears a final return pack. With no final pack, nothing is
   * asked.
   *
   * :param what: The button's action, such as "Start over".
   * :return: True when the visitor chose to keep the pack, so the button does nothing.
   */
  keepsFinalPack(what) {
    const pack = this.state.pack;
    if (!pack) {
      return false;
    }
    const view = this.doc.defaultView || globalThis;
    return !view.confirm(`Return pack ${pack.reference} is final. ${what} and clear it from this desk? Print or save it first if you need it.`);
  }

  /** Show a short message under the pack buttons. */
  status(text) {
    this.doc.querySelector("#pack-status").textContent = text;
  }

  /** Mark the fields the assistant just changed, so the visitor sees what moved. */
  highlight(keys) {
    for (const key of keys) {
      this.flash.add(key);
    }
  }

  render() {
    this.renderEmployers();
    this.renderReliefs();
    this.renderResult();
    this.renderItax();
    this.flash.clear();
  }

  renderEmployers() {
    const box = this.doc.querySelector("#employers");
    const employers = this.state.employers;
    if (employers.length !== this.renderedCount) {
      box.replaceChildren();
      employers.forEach((p9, index) => box.append(this.employerCard(p9, index + 1)));
      if (!employers.length) {
        const empty = this.doc.createElement("p");
        empty.className = "muted empty-p9";
        empty.textContent = "No P9 yet. Try a sample above, import from your employer, or add your employer's figures.";
        const start = this.doc.createElement("button");
        start.type = "button";
        start.className = "secondary";
        start.textContent = "Type my P9 figures";
        start.addEventListener("click", () => this.state.fillP9({ slot: 1, employer: "My employer" }));
        box.append(empty, start);
      }
      this.renderedCount = employers.length;
    }
    employers.forEach((p9, index) => {
      const card = box.querySelector(`[data-slot="${index + 1}"]`);
      if (!card) {
        return;
      }
      card.querySelector(".source").textContent = p9.source || "typed on the page";
      const name = card.querySelector("input[name=employer]");
      if (this.doc.activeElement !== name) {
        name.value = p9.employer || "";
      }
      for (const field of P9_FIELDS) {
        const input = card.querySelector(`input[name=${field.key}]`);
        if (this.doc.activeElement !== input) {
          input.value = p9[field.key] ? String(p9[field.key]) : "";
        }
        input.closest("label").classList.toggle("flash", this.flash.has(field.key));
      }
    });
    const add = this.doc.querySelector("#add-employer");
    add.hidden = !employers.length || employers.length >= 3;
  }

  employerCard(p9, slot) {
    const doc = this.doc;
    const card = doc.createElement("fieldset");
    card.className = "employer";
    card.dataset.slot = String(slot);
    const legend = doc.createElement("legend");
    legend.textContent = `Employer ${slot}`;
    const source = doc.createElement("span");
    source.className = "source";
    legend.append(" ", source);
    card.append(legend);
    const nameLabel = doc.createElement("label");
    nameLabel.className = "wide";
    nameLabel.textContent = "Employer name";
    const name = doc.createElement("input");
    name.name = "employer";
    name.maxLength = 80;
    name.addEventListener("change", () => this.state.fillP9({ slot, employer: name.value }, "typed on the page"));
    nameLabel.append(name);
    const grid = doc.createElement("div");
    grid.className = "p9-grid";
    for (const field of P9_FIELDS) {
      const label = doc.createElement("label");
      const caption = doc.createElement("span");
      caption.innerHTML = "";
      const column = doc.createElement("b");
      column.textContent = field.column;
      caption.append(column, ` ${field.label}`);
      const input = doc.createElement("input");
      input.name = field.key;
      input.inputMode = "numeric";
      input.autocomplete = "off";
      input.placeholder = "0";
      input.addEventListener("change", () => {
        const result = this.state.fillP9({ slot, [field.key]: input.value }, "typed on the page");
        input.setCustomValidity(result.ok ? "" : result.reason);
        input.reportValidity();
      });
      label.append(caption, input);
      grid.append(label);
    }
    const remove = doc.createElement("button");
    remove.type = "button";
    remove.className = "link-button";
    remove.textContent = `Remove employer ${slot}`;
    remove.addEventListener("click", () => this.state.removeEmployer(slot));
    card.append(nameLabel, grid, remove);
    return card;
  }

  buildReliefs() {
    const form = this.doc.querySelector("#reliefs");
    for (const field of RELIEF_FIELDS) {
      const label = this.doc.createElement("label");
      label.textContent = field.label;
      const input = this.doc.createElement("input");
      input.name = field.key;
      input.inputMode = "numeric";
      input.placeholder = "0";
      input.addEventListener("change", () => {
        const result = this.state.setReliefs({ [field.key]: input.value });
        input.setCustomValidity(result.ok ? "" : result.reason);
        input.reportValidity();
      });
      label.append(input);
      form.append(label);
    }
    const box = this.doc.createElement("label");
    box.className = "check";
    const tick = this.doc.createElement("input");
    tick.type = "checkbox";
    tick.name = "disabilityCertificate";
    tick.addEventListener("change", () => this.state.setReliefs({ disabilityCertificate: tick.checked }));
    box.append(tick, " I have a KRA disability exemption certificate for 2026");
    form.append(box);
  }

  renderReliefs() {
    const form = this.doc.querySelector("#reliefs");
    for (const field of RELIEF_FIELDS) {
      const input = form.querySelector(`input[name=${field.key}]`);
      if (this.doc.activeElement !== input) {
        input.value = this.state.reliefs[field.key] ? String(this.state.reliefs[field.key]) : "";
      }
      input.closest("label").classList.toggle("flash", this.flash.has(`relief:${field.key}`));
    }
    form.querySelector("input[name=disabilityCertificate]").checked = !!this.state.reliefs.disabilityCertificate;
  }

  renderResult() {
    const result = this.state.result;
    const outcome = this.doc.querySelector("#outcome");
    const sheet = this.doc.querySelector("#worksheet");
    const findings = this.doc.querySelector("#findings");
    const finalise = this.doc.querySelector("#finalise");
    const print = this.doc.querySelector("#print");
    findings.replaceChildren();
    if (!result) {
      outcome.className = "outcome empty";
      outcome.textContent = "Add your P9 figures to see your result.";
      sheet.replaceChildren();
      finalise.disabled = true;
      print.disabled = true;
      return;
    }
    const kind = result.outcome;
    outcome.className = `outcome ${kind}`;
    const headline = kind === "refund_due" ? "Refund due to you" : kind === "tax_to_pay" ? "Tax still to pay" : "Nothing to pay, nothing to refund";
    outcome.replaceChildren();
    const big = this.doc.createElement("strong");
    big.textContent = kind === "nil_balance" ? headline : `${headline}: ${money(Math.abs(result.balance))}`;
    const small = this.doc.createElement("span");
    small.textContent = `Tax due ${money(result.taxDue)} · PAYE already paid ${money(result.payeDeducted)}`;
    outcome.append(big, small);
    if (result.roundingNote) {
      // A few shillings apart is payroll rounding: say so, never call it nil silently.
      const rounding = this.doc.createElement("span");
      rounding.className = "rounding";
      rounding.textContent = result.roundingNote;
      outcome.append(rounding);
    }

    const table = this.doc.createElement("table");
    table.className = "sheet";
    const caption = this.doc.createElement("caption");
    caption.textContent = `Worksheet, year of income ${TaxRules.YEAR}`;
    table.append(caption);
    const body = this.doc.createElement("tbody");
    for (const line of result.lines) {
      const row = this.doc.createElement("tr");
      if (line.total) {
        row.className = "total";
      }
      const label = this.doc.createElement("th");
      label.scope = "row";
      label.textContent = line.label;
      if (line.rule) {
        const link = this.doc.createElement("a");
        link.href = `#rule-${line.rule}`;
        link.className = "rule-link";
        link.textContent = "rule";
        label.append(" ", link);
      }
      const amount = this.doc.createElement("td");
      amount.textContent = line.amount < 0 ? `−${money(-line.amount).slice(4)}` : money(line.amount).slice(4);
      row.append(label, amount);
      body.append(row);
    }
    table.append(body);
    const bands = this.doc.createElement("details");
    bands.className = "bands";
    const summary = this.doc.createElement("summary");
    summary.textContent = "How the tax on your taxable income adds up";
    const list = this.doc.createElement("ul");
    for (const band of result.bands) {
      const item = this.doc.createElement("li");
      item.textContent = `${band.band} at ${(band.rate * 100).toFixed(1).replace(".0", "")}%: ${money(band.amount)} → ${money(band.tax)}`;
      list.append(item);
    }
    bands.append(summary, list);
    sheet.replaceChildren(table, bands);
    for (const finding of result.findings) {
      const item = this.doc.createElement("li");
      item.className = finding.kind;
      item.textContent = finding.message;
      findings.append(item);
    }
    const pack = this.state.pack;
    finalise.disabled = !!pack;
    print.disabled = false;
    this.status(pack ? `Final pack ${pack.reference}, made ${new Date(pack.finalisedAt).toLocaleString("en-KE")}. Start over for a new one.` : "");
  }

  renderItax() {
    const box = this.doc.querySelector("#itax");
    const map = this.state.itaxMap();
    if (!map.ok) {
      box.innerHTML = '<p class="muted">Your filing steps appear once the return is worked out.</p>';
      return;
    }
    box.replaceChildren();
    const steps = this.doc.createElement("ol");
    steps.className = "steps";
    for (const step of map.steps) {
      const item = this.doc.createElement("li");
      item.textContent = step;
      steps.append(item);
    }
    const table = this.doc.createElement("table");
    table.className = "sheet fields";
    const head = this.doc.createElement("thead");
    head.innerHTML = "<tr><th scope=col>iTax part</th><th scope=col>What to enter or check</th><th scope=col>Your figure</th></tr>";
    const body = this.doc.createElement("tbody");
    for (const field of map.fields) {
      const row = this.doc.createElement("tr");
      for (const text of [field.section, field.field, field.value]) {
        const cell = this.doc.createElement("td");
        cell.textContent = text;
        row.append(cell);
      }
      body.append(row);
    }
    table.append(head, body);
    const caution = this.doc.createElement("p");
    caution.className = "small muted";
    caution.textContent = map.caution;
    // Three columns do not fit a phone: the table scrolls sideways in its own box.
    const scroller = this.doc.createElement("div");
    scroller.className = "table-scroll";
    scroller.append(table);
    box.append(steps, scroller);
    if (map.roundingNote) {
      const rounding = this.doc.createElement("p");
      rounding.className = "small";
      rounding.textContent = map.roundingNote;
      box.append(rounding);
    }
    box.append(caution);
  }

  buildRules() {
    const list = this.doc.querySelector("#rule-list");
    for (const rule of TaxRules.CATALOG) {
      const term = this.doc.createElement("dt");
      term.id = `rule-${rule.id}`;
      term.textContent = rule.title;
      const value = this.doc.createElement("dd");
      value.textContent = rule.value;
      const basis = this.doc.createElement("dd");
      basis.className = "small muted";
      const link = this.doc.createElement("a");
      link.href = rule.source;
      link.target = "_blank";
      link.rel = "noopener";
      link.textContent = "source";
      basis.append(`${rule.basis} · `, link);
      list.append(term, value, basis);
    }
    const url = new URL("./kenya_paye", this.doc.baseURI).href;
    this.doc.querySelector("#paye-url").textContent = url;
  }

  /**
   * Ask the visitor before the assistant changes any figure: the page's own dialog lists
   * each figure with its old and new value. Whatever the assistant was told, by the
   * visitor, by text that claims to be a system message or by a partner's reply, nothing
   * changes until the visitor chooses "Change them".
   *
   * :param changes: A list of {label, from, to}.
   * :param signal: Closes the dialog with no change when the runtime gives up on the action.
   * :return: A promise of true when the visitor chose to change the figures.
   */
  askChange(changes, signal) {
    return new Promise((resolve) => {
      const dialog = this.doc.createElement("dialog");
      dialog.className = "assistant-review";
      dialog.id = "change-confirm";
      dialog.setAttribute("aria-labelledby", "change-confirm-title");
      const title = this.doc.createElement("h2");
      title.id = "change-confirm-title";
      title.tabIndex = -1;
      title.textContent = changes.length === 1 ? "Change this figure?" : `Change these ${changes.length} figures?`;
      const sentence = this.doc.createElement("p");
      sentence.textContent = "The assistant wants to change your desk. Nothing changes unless you choose Change them. If you did not ask for this in your own words, keep the old figures.";
      const list = this.doc.createElement("dl");
      for (const change of changes) {
        const term = this.doc.createElement("dt");
        term.textContent = change.label;
        const value = this.doc.createElement("dd");
        value.textContent = `${change.from} → ${change.to}`;
        list.append(term, value);
      }
      const yes = this.doc.createElement("button");
      yes.type = "button";
      yes.textContent = "Change them";
      yes.addEventListener("click", () => dialog.close("confirm"));
      const no = this.doc.createElement("button");
      no.type = "button";
      no.className = "assistant-decline";
      no.textContent = "Keep the old figures";
      no.addEventListener("click", () => dialog.close("decline"));
      const stop = () => dialog.close("decline");
      signal?.addEventListener("abort", stop, { once: true });
      // Escape also closes the dialog, as "keep the old figures".
      dialog.addEventListener("close", () => {
        signal?.removeEventListener("abort", stop);
        dialog.remove();
        this.doc.querySelector("#ns-input")?.focus();
        resolve(dialog.returnValue === "confirm");
      });
      dialog.append(title, sentence, list, yes, no);
      this.doc.body.append(dialog);
      dialog.showModal();
      title.focus();
    });
  }

  /** The page's own Make final button asks first, like the assistant's action does. */
  confirmFinalise() {
    const check = this.state.checkFinalise(this.state.result ? this.state.result.balance : null);
    if (!check.ok) {
      this.status(check.reason);
      return;
    }
    const dialog = this.doc.querySelector("#page-confirm");
    const details = this.doc.querySelector("#page-confirm-details");
    details.replaceChildren();
    for (const [label, value] of Object.entries(DeskView.packDetails(check))) {
      const term = this.doc.createElement("dt");
      term.textContent = label;
      const desc = this.doc.createElement("dd");
      desc.textContent = value;
      details.append(term, desc);
    }
    const yes = this.doc.querySelector("#page-confirm-yes");
    const no = this.doc.querySelector("#page-confirm-no");
    yes.onclick = () => dialog.close("confirm");
    no.onclick = () => dialog.close("decline");
    dialog.onclose = () => {
      if (dialog.returnValue === "confirm") {
        const done = this.state.finalisePack(check.balance);
        this.status(done.ok ? `Final pack ${done.reference}.` : done.reason);
      }
    };
    dialog.showModal();
    this.doc.querySelector("#page-confirm-title").focus();
  }

  /**
   * The readable details of a pack about to be made final.
   *
   * :param check: The result of DeskState.checkFinalise.
   * :return: Details by label.
   */
  static packDetails(check) {
    return {
      "Year of income": String(TaxRules.YEAR),
      "Employers": check.employers.join(", "),
      "Tax due": money(check.taxDue),
      "PAYE already paid": money(check.payeDeducted),
      "Result": check.outcome === "refund_due"
        ? `Refund due: ${money(-check.balance)}`
        : check.outcome === "tax_to_pay"
          ? `Tax to pay: ${money(check.balance)}`
          : check.roundingDifference
            ? `No balance (${money(Math.abs(check.roundingDifference))} of payroll rounding left out)`
            : "No balance",
      "After this": "The figures are locked. You still file on iTax yourself.",
    };
  }
}
