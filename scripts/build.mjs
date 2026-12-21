// Builds every agent network in this repository with the agentify-website skill's
// build_network.mjs, so each .network.json is exactly what the browser loads.
//
//   node scripts/build.mjs           build and write
//   node scripts/build.mjs --check   check only, write nothing
//
// The skill's builder checks one network per manifest: networks[0]. Ushuru Desk publishes
// two (ushuru_desk for its own page, kenya_paye for other sites), so kenya_paye is
// checked against a temporary copy of the manifest that puts it first and lists only its
// actions. The real manifest is built last, so its discovery and bridge files win.
import { spawnSync } from "node:child_process";
import { copyFileSync, readFileSync, rmSync, writeFileSync, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const BUILDER = path.join(ROOT, "tools", "agentify-website", "scripts", "build_network.mjs");
const CHECK = process.argv.includes("--check");

function build(hocon, manifest, extra = []) {
  const args = [BUILDER, hocon, "--manifest", manifest, ...extra, ...(CHECK ? ["--check"] : [])];
  const run = spawnSync(process.execPath, args, { cwd: ROOT, encoding: "utf8" });
  process.stdout.write(run.stdout);
  process.stderr.write(run.stderr);
  if (run.status !== 0) {
    throw new Error(`Build failed: ${path.relative(ROOT, hocon)}`);
  }
}

/** Build a second network of a site against a manifest copy that names it first. */
function buildSecondary(siteDir, networkName, actions) {
  const manifestPath = path.join(siteDir, "agent-manifest.json");
  const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
  const entry = manifest.networks.find((network) => network.name === networkName);
  const copy = {
    ...manifest,
    networks: [entry],
    agent_mcp: { ...manifest.agent_mcp, network: entry.name, front_man: entry.front_man },
    actions: { ...manifest.actions, agentTools: actions },
  };
  const temp = path.join(siteDir, `.${networkName}.manifest.json`);
  writeFileSync(temp, `${JSON.stringify(copy, null, 2)}\n`);
  try {
    build(path.join(siteDir, `${networkName}.hocon`), temp, ["--out", path.join(siteDir, `${networkName}.network.json`)]);
  } finally {
    rmSync(temp, { force: true });
  }
}

const ushuru = path.join(ROOT, "sites", "ushuru");
buildSecondary(ushuru, "kenya_paye", ["compute_paye", "get_tax_rules"]);
build(path.join(ushuru, "ushuru_desk.hocon"), path.join(ushuru, "agent-manifest.json"));

const mbuyu = path.join(ROOT, "sites", "mbuyu-hr");
// Each site is deployed on its own, so the employer site carries a copy of the scripted
// demo model. Ushuru Desk's copy is the one to edit.
if (!CHECK) {
  copyFileSync(path.join(ushuru, "api", "_lib", "scripted-model.js"), path.join(mbuyu, "api", "_lib", "scripted-model.js"));
}
if (existsSync(path.join(mbuyu, "mbuyu_hr.hocon"))) {
  build(path.join(mbuyu, "mbuyu_hr.hocon"), path.join(mbuyu, "agent-manifest.json"));
}
console.log(CHECK ? "All networks check out." : "All networks built.");
