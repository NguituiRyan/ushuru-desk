// The action this site shares with tax sites, through its action bridge. The bridge frame
// has no HR page, so this module imports only the payroll and staff code.
//
// share_p9 hands an employee's 2026 P9 to the tax site the employee chose. The employee
// typed the share code into that site's page; it reaches this frame as private context
// (sly_data), and the P9 figures go back the same way, so no AI model sees either on the
// way. Once the tax site puts the figures on its page, its assistant can read them there.
import { HrState } from "../js/hr-state.js";

class BridgeActions {
  /**
   * The tax sites allowed to ask for a P9: Ushuru Desk and its Rytrix address. Salary
   * data is never shared with "*", and the deployed bridge allows no local origin.
   */
  static CALLERS = [
    "https://ushuru-desk.vercel.app",
    "https://ushuru.rytrix.co.ke",
  ];

  /**
   * Ushuru Desk's local dev server (npm run dev). It is allowed only when this bridge is
   * itself served from this computer, so local development works and the deployed bridge
   * never lists it.
   */
  static DEV_CALLERS = ["http://127.0.0.1:8090"];

  /**
   * The callers for the host this bridge is served from.
   *
   * :param host: The bridge page's host name; the current page's by default.
   * :return: CALLERS, plus DEV_CALLERS on 127.0.0.1 or localhost.
   */
  static callers(host = globalThis.location?.hostname) {
    const local = host === "127.0.0.1" || host === "localhost";
    return local ? [...BridgeActions.CALLERS, ...BridgeActions.DEV_CALLERS] : [...BridgeActions.CALLERS];
  }

  static registerActions(actions) {
    actions.register({
      name: "share_p9",
      description: "Share the 2026 P9 (tax deduction card) of the employee whose share code reached Mbuyu Freight HR as private context. It takes no arguments: the code arrives privately, so never ask for it. Returns the employer, the year and the months covered; the P9 figures go back to the tax site as private context, which no model reads on the way. Returns ok false when no valid code arrived.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.callers(),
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
