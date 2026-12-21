// Records the demo video's footage: drives the live sites in headless Chrome and saves
// a screencast of each scene as JPEG frames with their timestamps.
//
//   node video/record.mjs              all scenes
//   node video/record.mjs s2 s3        only these
//
// Output: video/out/frames/<scene>/NNNNN.jpg and video/out/frames/<scene>/frames.json.
// Needs Node 22+ (global WebSocket) and Chrome.
import { spawn } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(HERE, "out", "frames");
const CHROME = process.env.CHROME || path.join(process.env.LOCALAPPDATA || "", "Google", "Chrome", "Application", "chrome.exe");
const USHURU = process.env.USHURU_URL || "https://ushuru-desk.vercel.app/";
const MBUYU = process.env.MBUYU_URL || "https://mbuyu-hr.vercel.app/";
const PORT = 9337;
const WIDTH = 1280;
const HEIGHT = 720;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** A minimal Chrome DevTools Protocol client over one page's WebSocket. */
class Page {
  constructor(socket) {
    this.socket = socket;
    this.nextId = 1;
    this.pending = new Map();
    this.listeners = [];
    socket.addEventListener("message", (event) => this.receive(JSON.parse(event.data)));
  }

  static async open() {
    const created = await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: "PUT" }).then((r) => r.json());
    const socket = new WebSocket(created.webSocketDebuggerUrl);
    await new Promise((resolve, reject) => {
      socket.addEventListener("open", resolve, { once: true });
      socket.addEventListener("error", reject, { once: true });
    });
    return new Page(socket);
  }

  receive(message) {
    if (message.id && this.pending.has(message.id)) {
      const { resolve, reject } = this.pending.get(message.id);
      this.pending.delete(message.id);
      if (message.error) {
        reject(new Error(`${message.error.message}`));
      } else {
        resolve(message.result);
      }
    } else if (message.method) {
      for (const listener of this.listeners) {
        listener(message);
      }
    }
  }

  send(method, params = {}) {
    const id = this.nextId++;
    this.socket.send(JSON.stringify({ id, method, params }));
    return new Promise((resolve, reject) => this.pending.set(id, { resolve, reject }));
  }

  async eval(expression) {
    const result = await this.send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
    if (result.exceptionDetails) {
      throw new Error(`Page error: ${result.exceptionDetails.exception?.description || result.exceptionDetails.text}`);
    }
    return result.result.value;
  }

  async goto(url) {
    await this.send("Page.navigate", { url });
    await this.waitFor("document.readyState === 'complete'", 30000);
  }

  async waitFor(condition, timeout = 30000) {
    const start = Date.now();
    while (Date.now() - start < timeout) {
      if (await this.eval(`!!(${condition})`).catch(() => false)) {
        return;
      }
      await sleep(150);
    }
    throw new Error(`Timed out waiting for: ${condition}`);
  }

  /** Type text into the focused element, one character at a time, like a person. */
  async type(selector, text, perChar = 38) {
    await this.eval(`(() => { const e = document.querySelector(${JSON.stringify(selector)}); e.scrollIntoView({block: "nearest"}); e.focus(); })()`);
    for (const char of text) {
      await this.send("Input.insertText", { text: char });
      await sleep(perChar);
    }
  }

  async enter() {
    const key = { key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13 };
    await this.send("Input.dispatchKeyEvent", { type: "keyDown", ...key, text: "\r" });
    await this.send("Input.dispatchKeyEvent", { type: "keyUp", ...key });
  }

  /** Click the first element matching selector whose text includes text. */
  async click(selector, text = "") {
    const ok = await this.eval(`(() => {
      const e = [...document.querySelectorAll(${JSON.stringify(selector)})].find((n) => n.textContent.includes(${JSON.stringify(text)}));
      if (!e) return false;
      e.scrollIntoView({block: "nearest"});
      e.click();
      return true;
    })()`);
    if (!ok) {
      throw new Error(`Nothing to click: ${selector} "${text}"`);
    }
  }

  /** Scroll the window so an element sits near the top, smoothly. */
  async scrollTo(selector, offset = 80) {
    await this.eval(`(() => { const e = document.querySelector(${JSON.stringify(selector)}); window.scrollTo({top: e.getBoundingClientRect().top + scrollY - ${offset}, behavior: "smooth"}); })()`);
    await sleep(900);
  }

  /** Scroll the chat panel to its newest message. */
  async chatToEnd() {
    await this.eval(`(() => { const m = document.querySelector("#ns-msgs"); if (m) m.scrollTo({top: m.scrollHeight, behavior: "smooth"}); })()`);
  }

  async startRecording(scene) {
    const dir = path.join(OUT, scene);
    rmSync(dir, { recursive: true, force: true });
    mkdirSync(dir, { recursive: true });
    this.frames = [];
    this.frameDir = dir;
    this.recordStart = Date.now() / 1000;
    this.onFrame = async (message) => {
      if (message.method !== "Page.screencastFrame") {
        return;
      }
      const { data, metadata, sessionId } = message.params;
      const file = `${String(this.frames.length).padStart(5, "0")}.jpg`;
      writeFileSync(path.join(dir, file), Buffer.from(data, "base64"));
      this.frames.push({ file, t: metadata.timestamp });
      this.send("Page.screencastFrameAck", { sessionId }).catch(() => {});
    };
    this.listeners.push(this.onFrame);
    await this.send("Page.startScreencast", { format: "jpeg", quality: 88, maxWidth: WIDTH, maxHeight: HEIGHT, everyNthFrame: 1 });
    // Nudge a repaint so the first frame arrives at once.
    await this.eval("document.body.style.outline = '0px solid transparent'; 1");
  }

  async stopRecording() {
    const end = Date.now() / 1000;
    await this.send("Page.stopScreencast");
    this.listeners = this.listeners.filter((listener) => listener !== this.onFrame);
    writeFileSync(path.join(this.frameDir, "frames.json"), JSON.stringify({ start: this.recordStart, end, frames: this.frames }, null, 1));
    return { frames: this.frames.length, seconds: end - this.recordStart };
  }
}

/** Ask Ushuru Desk's chat something and wait for the reply to finish. */
async function ask(page, text, until) {
  const before = await page.eval(`document.querySelectorAll("#ns-msgs .ns-msg").length`);
  await page.type("#ns-input", text);
  await sleep(250);
  await page.enter();
  await page.waitFor(`document.querySelectorAll("#ns-msgs .ns-msg").length > ${before}`, 15000);
  if (until) {
    await page.waitFor(until, 40000);
  }
  await sleep(700);
  await page.chatToEnd();
}

const SCENES = {
  // The problem and the product: the hero, then the desk.
  async s1(page) {
    await page.goto(USHURU);
    await page.waitFor(`document.querySelector("#ns-input")`, 20000);
    await sleep(1200);
    await page.startRecording("s1");
    await sleep(6500);
    await page.eval(`window.scrollTo({top: 330, behavior: "smooth"})`);
    await sleep(5000);
  },
  // Brian: two jobs, tax to pay.
  async s2(page) {
    await page.startRecording("s2");
    await sleep(600);
    await ask(page, "Load the Brian sample and tell me why he owes tax.", `document.querySelector(".outcome")?.innerText.includes("90,851")`);
    await sleep(1500);
    await page.scrollTo("#outcome", 90);
    await sleep(4000);
  },
  // Wanjiru: a missed insurance relief.
  async s3(page) {
    await page.scrollTo("#desk", 70);
    await page.startRecording("s3");
    await sleep(500);
    await page.click("button.chip", "Wanjiru");
    await sleep(1500);
    await ask(page, "I paid 4,000 a month for life insurance.", `document.querySelector(".outcome")?.innerText.includes("7,195")`);
    await sleep(1200);
    await page.scrollTo("#outcome", 90);
    await sleep(3500);
  },
  // The fictional employer's portal: a share code on the page.
  async s4(page) {
    await page.goto(MBUYU);
    await page.waitFor(`document.querySelector("#persona")?.options.length`, 20000);
    await sleep(800);
    await page.startRecording("s4");
    await sleep(2600);
    await page.eval(`(() => { const s = document.querySelector("#persona"); s.value = "brian"; s.dispatchEvent(new Event("change")); })()`);
    await sleep(1600);
    await page.scrollTo("#p9-card", 70);
    await sleep(1400);
    await page.click("#make-code");
    await sleep(800);
    await page.scrollTo("#share-box", 260);
    await sleep(4200);
  },
  // Back on Ushuru Desk: consent, private context, the P9 arrives.
  async s5(page) {
    await page.goto(USHURU);
    await page.waitFor(`document.querySelector("#ns-input")`, 20000);
    await page.click("#new-desk");
    await page.eval(`document.querySelector("#import-box").open = true; 1`);
    await page.scrollTo("#desk", 70);
    await sleep(800);
    await page.startRecording("s5");
    await sleep(800);
    await page.type("#share-code", "MBY-3HBR-9XTA", 70);
    await page.eval(`document.querySelector("#share-code").dispatchEvent(new Event("change", {bubbles: true})); 1`);
    await sleep(700);
    await ask(page, "Import my P9 from my employer.", `document.querySelector("#ns-msgs .ns-consent button")`);
    await sleep(3200);
    await page.click("#ns-msgs .ns-consent button", "Allow");
    await page.waitFor(`document.body.innerText.includes("imported from the employer's HR site")`, 40000);
    await sleep(1500);
    await page.chatToEnd();
    await page.scrollTo("#employers", 90);
    await sleep(4000);
  },
  // The iTax map, then the irreversible step asks first.
  async s6(page) {
    await page.startRecording("s6");
    await sleep(400);
    await ask(page, "What do I type on iTax?", `document.querySelector("#ns-msgs")?.innerText.includes("30 April 2027")`);
    await sleep(800);
    await page.scrollTo("#file", 70);
    await sleep(3000);
    await ask(page, "Make my return pack final.", `document.querySelector("dialog[open]")`);
    await sleep(3500);
    await page.eval(`[...document.querySelectorAll("dialog[open] button")].find((b) => b.textContent.includes("Make it final")).click(); 1`);
    await page.waitFor(`document.querySelector("#ns-msgs")?.innerText.includes("UD-2026")`, 30000);
    await sleep(1200);
    await page.chatToEnd();
    await sleep(3000);
  },
  // The end card.
  async s7(page) {
    await page.goto(pathToFileURL(path.join(HERE, "endcard.html")).href);
    await sleep(600);
    await page.startRecording("s7");
    await sleep(3000);
  },
};

async function main() {
  const wanted = process.argv.slice(2);
  const names = wanted.length ? wanted : Object.keys(SCENES);
  const profile = mkdtempSync(path.join(os.tmpdir(), "ushuru-rec-"));
  const chrome = spawn(CHROME, [
    "--headless=new", `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`,
    `--window-size=${WIDTH},${HEIGHT}`, "--hide-scrollbars", "--force-device-scale-factor=1",
    "--no-first-run", "--no-default-browser-check", "--mute-audio", "about:blank",
  ], { stdio: "ignore" });
  try {
    for (let i = 0; i < 50; i++) {
      try {
        await fetch(`http://127.0.0.1:${PORT}/json/version`);
        break;
      } catch {
        await sleep(200);
      }
    }
    const page = await Page.open();
    await page.send("Page.enable");
    await page.send("Runtime.enable");
    await page.send("Emulation.setDeviceMetricsOverride", { width: WIDTH, height: HEIGHT, deviceScaleFactor: 1, mobile: false });
    for (const name of names) {
      await SCENES[name](page);
      const result = await page.stopRecording();
      console.log(`${name}: ${result.frames} frames, ${result.seconds.toFixed(1)} s`);
    }
    page.socket.close();
  } finally {
    chrome.kill();
    await sleep(500);
    rmSync(profile, { recursive: true, force: true });
  }
}

await main();
