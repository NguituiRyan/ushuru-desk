// A partner whose hidden bridge frame never answers: reading its tool list fails after 25 s,
// and the visitor is never asked to open a window. The old runtime fell back to a window
// prompt with no time limit, so a chat waited for good after Allow. Run: npm test
import assert from "node:assert/strict";
import { mock, test } from "node:test";

const RUNTIME = "../sites/ushuru/runtime/action-transport.js";

test("a partner's tool list waits 25 s for a silent hidden frame, then fails, with no window and no prompt", async () => {
  const opened = [];
  const prompts = [];
  const frames = [];
  globalThis.window = { addEventListener() {}, removeEventListener() {}, open: (...args) => { opened.push(args); return null; } };
  globalThis.document = {
    createElement(tag) {
      const element = { tag, style: {}, append() {}, addEventListener() {}, showModal() { prompts.push(tag); }, close() {}, remove() { element.removed = true; }, contentWindow: {} };
      if (tag === "iframe") frames.push(element);
      return element;
    },
    body: { append() {} },
  };
  const flush = () => new Promise((resolve) => setImmediate(resolve));
  mock.timers.enable({ apis: ["setTimeout", "setInterval"] });
  try {
    const { registerRemoteActions } = await import(RUNTIME);
    const registry = { entries: new Map(), discoveryIssues: [], register() { throw new Error("no tools expected"); } };
    let outcome = null;
    registerRemoteActions(registry, { base: "https://school.example", network: "school" }, { actions: { version: 1, bridge: "bridge/action-bridge.html" } })
      .then(() => { outcome = "registered"; }, (error) => { outcome = error; });
    await flush();
    mock.timers.tick(24999);
    await flush();
    assert.equal(outcome, null, "it must wait the full 25 s for the frame");
    mock.timers.tick(2);
    await flush();
    await flush();
    assert.match(String(outcome?.message), /Action bridge unavailable/);
    assert.equal(opened.length, 0, "no window was opened");
    assert.deepEqual(prompts, [], "the visitor was never asked to open one");
    assert.equal(frames.length, 1);
    assert.ok(frames[0].removed, "the hidden frame is removed");
  } finally {
    mock.timers.reset();
    delete globalThis.window;
    delete globalThis.document;
  }
});
