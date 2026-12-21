// The page object. index.html, site.js and site-actions.js all import this module by the
// same URL, so there is one desk per page. The assistant's actions call these methods,
// and so do the page's own buttons (through DeskState).
import { DeskState } from "./desk-state.js";
import { DeskView } from "./desk-view.js";
import { TaxEngine, P9_FIELDS, RELIEF_FIELDS } from "./tax-engine.js";
import { TaxRules } from "./tax-rules.js";

class DeskPage {
  constructor() {
    const storage = typeof sessionStorage === "undefined" ? null : sessionStorage;
    this.state = new DeskState(storage);
    this.view = typeof document === "undefined" ? null : new DeskView(this.state, document);
  }

  start() {
    if (this.view) {
      this.view.start();
      const employerLink = document.querySelector("#employer-link");
      if (employerLink) {
        employerLink.href = DeskPage.employerSiteUrl();
      }
    }
  }

  /** Where the fictional employer's HR site lives: next to this site, or on its own host. */
  static employerSiteUrl() {
    const here = typeof location === "undefined" ? "" : location.hostname;
    if (here === "localhost" || here === "127.0.0.1") {
      return "http://127.0.0.1:8091/";
    }
    return "https://mbuyu-hr.vercel.app/";
  }

  readState() {
    const summary = this.state.summary();
    summary.employerImport.employerSiteLink = DeskPage.employerSiteUrl();
    return summary;
  }

  rules() {
    return { year: TaxRules.YEAR, rules: TaxRules.CATALOG };
  }

  fillP9(args) {
    this.view?.highlight(P9_FIELDS.map((field) => field.key).filter((key) => Object.hasOwn(args, key)));
    return this.state.fillP9(args, "filled by the assistant");
  }

  loadSample(id) {
    return this.state.loadSample(id);
  }

  setReliefs(args) {
    this.view?.highlight(RELIEF_FIELDS.map((field) => `relief:${field.key}`).filter((key) => Object.hasOwn(args, key.slice(7))));
    return this.state.setReliefs(args);
  }

  computeReturn() {
    return this.state.computeReturn();
  }

  itaxMap() {
    return this.state.itaxMap();
  }

  checkFinalise(expectedBalance) {
    return this.state.checkFinalise(expectedBalance);
  }

  finalisePack(expectedBalance) {
    return this.state.finalisePack(expectedBalance);
  }

  employerShare() {
    return this.state.employerShare();
  }

  applyEmployerP9(figures) {
    this.view?.highlight(P9_FIELDS.map((field) => field.key));
    const result = this.state.applyEmployerP9(figures);
    if (result.ok && typeof document !== "undefined") {
      const input = document.querySelector("#share-code");
      if (input) {
        input.value = "";
      }
    }
    return result;
  }

  computePaye(args) {
    return TaxEngine.monthlyPaye(args);
  }
}

export class App {
  static page = new DeskPage();
}

if (typeof document !== "undefined") {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => App.page.start());
  } else {
    App.page.start();
  }
}
