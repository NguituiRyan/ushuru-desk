// Boots the challenge's reference runtime for this folder's network. On your own site,
// copy the skill's runtime/ folder and set RUNTIME to where it is.
const RUNTIME = new URL("../../runtime/", import.meta.url);
const SITE = new URL("./", import.meta.url);

async function start() {
  const status = document.querySelector("#assistant-status");
  try {
    const { boot } = await import(new URL("index.js", RUNTIME).href);
    const { engine } = await boot("#agent-app", {
      originUrl: SITE.href,
      sandboxWorkerUrl: new URL("sandbox-worker.js", RUNTIME).href,
    });
    // The runtime's own consent card asks before any contact with Ushuru Desk.
    status.textContent = engine.mockLLM
      ? "Demo mode: a scripted model answers. Add your own key in AI model settings to use a real AI model."
      : "";
  } catch (error) {
    status.textContent = "The assistant could not load.";
    console.error("Assistant startup failed", error);
  }
}

start();
