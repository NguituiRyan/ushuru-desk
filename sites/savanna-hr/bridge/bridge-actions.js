// The action this site shares with tax sites, through its action bridge. The bridge frame
// has no HR page, so this module imports only the payroll and staff code.
//
// share_p9 hands an employee's 2026 P9 to the tax site the employee chose. The employee
// typed the share code into that site's page; it reaches this frame as private context
// (sly_data), and the P9 figures go back the same way. No AI model sees either.
import { HrState } from "../js/hr-state.js";

class BridgeActions {
  /**
   * The tax sites allowed to ask for a P9: Ushuru Desk, its Rytrix address, and its local
   * dev server. Salary data is never shared with "*".
   */
  static CALLERS = [
    "https://ushuru-desk.vercel.app",
    "https://ushuru.rytrix.co.ke",
    "http://127.0.0.1:8090",
  ];

  static registerActions(actions) {
    actions.register({
      name: "share_p9",
      description: "Share the 2026 P9 (tax deduction card) of the employee whose one-time share code reached Savanna Logistics HR as private context. It takes no arguments: the code arrives privately, so never ask for it. Returns the employer, the year and the months covered; the P9 figures go back to the tax site as private context that no model reads. Returns ok false when no valid code arrived.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.CALLERS,
      slyData: {
        reads: ["p9_share_code"],
        writes: ["p9_figures"],
      },
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: (args, context) => BridgeActions.shareP9(context?.slyData?.p9_share_code),
    });
  }

  /**
   * Look up the P9 for a share code.
   *
   * :param code: The share code from private context.
   * :return: A summary for the model, with the figures in sly_data, or a refusal.
   */
  static shareP9(code) {
    const found = HrState.p9ForCode(code);
    if (!found.ok) {
      return found;
    }
    return {
      ok: true,
      employer: found.p9.employer,
      year: found.p9.year,
      months: found.p9.months,
      sly_data: { p9_figures: found.p9 },
    };
  }
}

export const registerActions = BridgeActions.registerActions;
