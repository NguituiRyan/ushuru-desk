// The HR portal's page object: the state, its view, and the methods the site actions call.
import { HrState } from "./hr-state.js";
import { HrView } from "./hr-view.js";

class HrPage {
  constructor() {
    const storage = typeof sessionStorage === "undefined" ? null : sessionStorage;
    this.state = new HrState(storage);
    if (typeof document !== "undefined" && document.querySelector("#persona")) {
      this.view = new HrView(this.state);
    }
  }

  readState() {
    return this.state.summary();
  }

  createShareCode() {
    const result = this.state.createShareCode();
    if (result.ok) {
      this.view?.highlight("#p9-card");
    }
    return result;
  }
}

export class App {
  static page = new HrPage();
}
