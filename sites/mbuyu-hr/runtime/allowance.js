// allowance.js: what one partner call may spend of the visitor's tokens. Added to the
// reference runtime; runtime/README.md lists it with the other edits.
//
// The consent card used to show an estimate worked out from the length of the request alone,
// and a partner's agents spent 45 to 65 times that. What a partner will spend cannot be known
// before its agents have run, so the card states a limit, and this class keeps it: a call
// that might pass the limit is not made, and the provider is told how long the reply may be.

// Room for the partner's agents to finish an ordinary answer.
export const PARTNER_TOKEN_LIMIT = 15000;

// The least room worth starting a reply with. Below it the partner is stopped instead.
const REPLY_ROOM = 800;

export class AllowanceReached extends Error {
  constructor(allowance) {
    super(`it was stopped at the limit of ${allowance.limit.toLocaleString("en")} tokens that the visitor agreed to, before it finished. Tell the visitor, and do not retry`);
    this.name = "AllowanceReached";
  }
}

export class Allowance {
  /** `within` is the allowance of the partner that makes this call, when one partner calls another. */
  constructor(limit = PARTNER_TOKEN_LIMIT, within = null) {
    this.limit = within ? Math.min(limit, within.left) : limit;
    this.within = within;
    this.spent = 0;
    this.stopped = false;
  }

  get left() { return Math.max(0, this.limit - this.spent); }

  /** A cautious size for a prompt: real prompts run at 2.8 characters to a token or more. */
  static size(messages, tools) {
    return Math.ceil(JSON.stringify({ messages, tools: tools || [] }).length / 2.5);
  }

  /** The longest reply the next call may have. Throws when there is no room for the call. */
  room(messages, tools) {
    const room = this.left - Allowance.size(messages, tools);
    if (room < REPLY_ROOM) {
      this.stopped = true;
      throw new AllowanceReached(this);
    }
    return room;
  }

  /** Count one finished call. Without the provider's own count, use the cautious size. */
  charge(usage, messages, tools, reply) {
    const counted = (usage?.prompt_tokens || 0) + (usage?.completion_tokens || 0);
    const tokens = counted || Allowance.size(messages, tools) + Math.ceil(JSON.stringify(reply || "").length / 2.5);
    for (let allowance = this; allowance; allowance = allowance.within) allowance.spent += tokens;
  }
}
