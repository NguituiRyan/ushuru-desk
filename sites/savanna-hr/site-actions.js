// Registers the HR portal's operations with the agent runtime. agent-manifest.json loads
// this module through "actions.module"; only the names in "actions.agentTools" become
// website_<name> tools. share_p9 is not here: it exists only in the action bridge, for
// the tax sites the employee chooses.
import { App } from "./js/app.js";

class SiteActions {
  static registerActions(actions) {
    actions.register({
      name: "get_hr_state",
      description: "Read the HR portal: the employer, the signed-in person's role, job title and staff number (never a name), their monthly gross pay, latest payslip, pay so far this year and leave left, whether their 2026 P9 is ready and whether a share code is shown on the page, the tax site link, and what the portal cannot do. For an HR officer, also a summary of the staff's P9s. Changes nothing. Call it first in each turn.",
      effect: "read",
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: () => App.page.readState(),
    });
    actions.register({
      name: "create_share_code",
      description: "Show the signed-in employee their one-time 2026 P9 share code on the page, so they can import their P9 into a tax site such as Ushuru Desk. The code is shown only on the page: you never see it, so never repeat or ask for it. Call it when the employee asks to share their P9 with a tax site or for a share code. Returns where the code is, or ok false with the reason, such as an HR officer being signed in.",
      effect: "write",
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: () => App.page.createShareCode(),
    });
  }
}

// The runtime calls the module's registerActions export.
export const registerActions = SiteActions.registerActions;
