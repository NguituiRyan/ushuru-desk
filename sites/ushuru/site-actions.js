// Registers Ushuru Desk's operations with the agent runtime. agent-manifest.json loads
// this module through "actions.module"; only the names in "actions.agentTools" become
// website_<name> tools. Each action wraps a method of the page object (js/app.js), so the
// assistant and the page's own buttons share one set of rules. Operations refuse bad
// input with {ok: false, reason} before changing anything.
import { App } from "./js/app.js";
import { P9_FIELDS, RELIEF_FIELDS } from "./js/tax-engine.js";
import { SampleData } from "./js/sample-data.js";
import { SharedActions } from "./js/shared-actions.js";

// What the assistant is told when the visitor kept the old figures in the page's dialog.
const KEPT = "The visitor chose Keep the old figures in the page's own dialog, so nothing changed. Say so in one line. Change a figure only when the visitor asks for it in their own words, and do not try this change again unless they do.";

// Added to each write's description: the page, not the model, decides whether it runs.
const ASKS = " The page first shows the visitor each figure it would change, old and new, and changes nothing unless they agree; if they keep the old figures, the result says so.";

const AMOUNT = (description) => ({
  type: "number",
  minimum: 0,
  maximum: 1000000000,
  description,
});

class SiteActions {
  static registerActions(actions) {
    for (const definition of SiteActions.definitions()) {
      actions.register(definition);
    }
  }

  static definitions() {
    return [
      SiteActions.readState(),
      SiteActions.readRules(),
      SiteActions.loadSample(),
      SiteActions.fillP9(),
      SiteActions.setReliefs(),
      SiteActions.computeReturn(),
      SiteActions.itaxMap(),
      SiteActions.employerShare(),
      SiteActions.applyEmployerP9(),
      SiteActions.finalisePack(),
      SiteActions.computePaye(),
    ];
  }

  /**
   * Run one of the assistant's writes only after the visitor has seen what it changes.
   * The operation first runs on a copy of the desk; when it would change any figure, the
   * page's own dialog lists each one, old and new, and the write runs only if the visitor
   * agrees. So text that claims to be a system order, a partner's reply or a pasted
   * document can never change a figure by itself, whatever the model makes of it.
   *
   * :param operation: Runs the write on a DeskState (the copy first, then the desk).
   * :param apply: Runs the write on the page, after the visitor agreed.
   * :param signal: From the runtime; closes the dialog if it gives up on the action.
   * :param options: {askWhenEmpty: false} lets a sample load onto an empty desk unasked.
   * :return: The write's result, the desk's refusal, or {ok: false, keptOldFigures} .
   */
  static async guarded(operation, apply, signal, { askWhenEmpty = true } = {}) {
    const preview = App.page.preview(operation);
    if (!preview.ok) {
      return preview;
    }
    const quiet = preview.changes.length === 0 || (!askWhenEmpty && App.page.state.isEmpty());
    if (!quiet && !await App.page.askChange(preview.changes, signal)) {
      return { ok: false, keptOldFigures: true, reason: KEPT };
    }
    return apply();
  }

  static readState() {
    return {
      name: "get_desk_state",
      description: "Read the desk: today's date, the tax year and filing window, employerCount (employer boxes on the page, how many have P9 pay, how many employers the filer had when the page knows, and onlyEmployer), each employer's P9 figures and where they came from, the reliefs entered, the worked-out return (outcome, balance, lines and findings) if any, the final return pack if made, whether an employer share code is typed in, the sample filers, and what the desk cannot do. Never contains names, KRA PINs or share codes. Changes nothing. Call it first in each turn: the visitor can also change the page.",
      effect: "read",
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: () => App.page.readState(),
    };
  }

  static readRules() {
    return SharedActions.rules();
  }

  static loadSample() {
    return {
      name: "load_sample",
      description: "Replace the desk with a synthetic sample filer and work out their return: 'wanjiru' (one job all year) or 'brian' (a full-time job plus part-time lecturing). Call it only when the visitor asks to try a sample or a demo. When the desk already holds figures, the page asks the visitor before replacing them. Returns the sample's story and employers.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["sample"],
        properties: {
          sample: { type: "string", enum: SampleData.FILERS.map((filer) => filer.id), description: "The sample the visitor chose." },
        },
      },
      // A sample replaces the whole desk, so it asks unless the desk is empty.
      execute: (args, context) => SiteActions.guarded((desk) => desk.loadSample(args.sample), () => App.page.loadSample(args.sample), context?.signal, { askWhenEmpty: false }),
    };
  }

  static fillP9() {
    const properties = {
      slot: { type: "integer", minimum: 1, maximum: 3, description: "Which employer: 1 for the first, 2 for a second job in 2026, 3 for a third." },
      employer: { type: "string", maxLength: 80, description: "The employer's name as the visitor gave it. Optional." },
    };
    for (const field of P9_FIELDS) {
      properties[field.key] = AMOUNT(`P9 ${field.column}: ${field.label}, the yearly total in KES, as the visitor gave it.`);
    }
    return {
      name: "fill_p9",
      description: "Put the yearly P9 totals the visitor typed in the chat into one employer's P9 on the page. Give only the fields the visitor gave; others stay as they are. Then call compute_return. With only slot (and employer), it opens an empty box for another 2026 job whose P9 the visitor has not added, and the desk flags the missing P9. Returns the slot's figures, or ok false with the reason. The visitor can correct any field on the page." + ASKS,
      effect: "write",
      inputSchema: { type: "object", additionalProperties: false, required: ["slot"], properties },
      execute: (args, context) => SiteActions.guarded((desk) => desk.fillP9(args, "filled by the assistant"), () => App.page.fillP9(args), context?.signal),
    };
  }

  static setReliefs() {
    const properties = {};
    for (const field of RELIEF_FIELDS) {
      properties[field.key] = AMOUNT(`${field.label}, the 2026 yearly total in KES, as the visitor gave it.`);
    }
    properties.disabilityCertificate = { type: "boolean", description: "True only if the visitor says they hold a KRA disability exemption certificate for 2026." };
    return {
      name: "set_reliefs",
      description: "Record reliefs and deductions that are not on the visitor's P9: insurance premiums they paid themselves, personal pension contributions, mortgage interest, post-retirement medical fund, and a disability exemption certificate. Give only what the visitor said; others stay as they are. Then call compute_return. Returns the reliefs now on the desk." + ASKS,
      effect: "write",
      inputSchema: { type: "object", additionalProperties: false, properties },
      execute: (args, context) => SiteActions.guarded((desk) => desk.setReliefs(args), () => App.page.setReliefs(args), context?.signal),
    };
  }

  static computeReturn() {
    return {
      name: "compute_return",
      description: "Work out the 2026 return from the figures on the desk with the site's own code and show it on the page: taxable income, tax by band, reliefs, tax due, PAYE paid and the balance (outcome refund_due, tax_to_pay or nil_balance), each line with its rule, plus findings such as what two jobs left to pay and why (twoJobs) or a missing P9. Returns the worksheet, or ok false when a P9 is missing. Report its numbers exactly; never do the sums yourself. When the worksheet has a roundingNote, tax due and PAYE differ by under KES 50 of monthly payroll rounding (the P9's tax charged, column L, can differ from the worksheet's tax by the same amount) and the balance is 0 on purpose: give the visitor that note in one line. It is not an error and does not stop the pack being made final.",
      effect: "write",
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: () => App.page.computeReturn(),
    };
  }

  static itaxMap() {
    return {
      name: "get_itax_map",
      description: "Read the filing steps for iTax and, for the worked-out return, what to enter or check in each part of the employment-income return, with the visitor's figures. Changes nothing. Returns ok false when there is no worksheet yet.",
      effect: "read",
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: () => App.page.itaxMap(),
    };
  }

  static employerShare() {
    return {
      name: "get_employer_share",
      description: "Get ready to import the visitor's P9 from their employer's HR site. Reads the employer and the share code the visitor typed in the page's 'Import from your employer' box, and passes the code on as private context: you never see it, so never ask for it in the chat. Returns the employer site's name and the partner tool to ask, or ok false with what the visitor must do first. Changes nothing.",
      effect: "read",
      slyData: { writes: ["p9_share_code"] },
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: () => App.page.employerShare(),
    };
  }

  static applyEmployerP9() {
    return {
      name: "apply_employer_p9",
      description: "Fill the P9 on the page from the figures the employer's HR site sent back as private context, after the partner answered. You do not see the figures in this result; call compute_return next, then get_desk_state if you need them. Returns the employer and the slot filled, or ok false when no P9 has arrived." + ASKS,
      effect: "write",
      slyData: { reads: ["p9_figures"] },
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: (args, context) => SiteActions.guarded((desk) => desk.applyEmployerP9(context?.slyData?.p9_figures), () => App.page.applyEmployerP9(context?.slyData?.p9_figures), context?.signal),
    };
  }

  static finalisePack() {
    return {
      name: "finalise_return_pack",
      description: "Make the visitor's 2026 return pack final: lock the worksheet and iTax figures under a reference the visitor keeps. It cannot be undone; a change needs a new desk. Call it only when the visitor asks to finalise or lock the pack. Pass the balance from compute_return. The browser asks the visitor to confirm. Returns the reference and outcome, or ok false with the reason, such as the figures having changed. A worksheet roundingNote (payroll rounding under KES 50) is no reason to hold back.",
      effect: "irreversible",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["expectedBalance"],
        properties: {
          expectedBalance: { type: "number", minimum: -1000000000, maximum: 1000000000, description: "The balance from the latest compute_return or get_desk_state worksheet: positive is tax to pay, negative is a refund." },
        },
      },
      execute: (args) => App.page.finalisePack(args.expectedBalance),
    };
  }

  static computePaye() {
    return SharedActions.paye();
  }
}

// The runtime calls the module's registerActions export.
export const registerActions = SiteActions.registerActions;
