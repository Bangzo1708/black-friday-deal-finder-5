// DealHound — black-friday-deal-finder-01 entry (Node 22, standard library only).
//
// The site lives in app/ beside this file: plain static files, ES modules, no
// build step, no network loads. This program hands it in: it copies app/ and
// screenshots/ into the output directory and writes dossier.json there with
// the vendored make.fun library, which is the summary the judge reads.
//
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// The grader runs this program twice and requires byte-identical output, so
// it writes nothing time-dependent: same inputs, same bytes, every run.

import { chmodSync, cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-frontend.ts";

const REPO_ROOT = fileURLToPath(new URL(".", import.meta.url));
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

// The scorer's own caps, from the kit's reference/gate.json: at most 4
// screenshots, each at most 256 KiB; app/ at most 993 entries and 16 MiB;
// the dossier text at most 160 KiB.
const DOSSIER_CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  app_max_files: 993,
  app_max_bytes: 16777216,
};

function fail(message) {
  throw new Error("dealhound main: " + message);
}

function copyTree(source, target) {
  if (!existsSync(source)) fail("missing directory: " + source);
  mkdirSync(target, { recursive: true });
  cpSync(source, target, { recursive: true });
}

function countEntries(dir) {
  let total = 0;
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    total += 1;
    if (statSync(p).isDirectory()) total += countEntries(p);
  }
  return total;
}

// make.fun collects the outputs as another user than the one this program
// runs as, so every file and folder under the output must be world-readable.
function openPermissions(root) {
  for (const name of readdirSync(root)) {
    const p = join(root, name);
    const st = statSync(p);
    if (st.isDirectory()) {
      chmodSync(p, 0o755);
      openPermissions(p);
    } else {
      chmodSync(p, 0o644);
    }
  }
}

function main() {
  const appDir = join(REPO_ROOT, "app");
  const shotsDir = join(REPO_ROOT, "screenshots");
  if (!existsSync(join(appDir, "index.html"))) fail("app/index.html is missing");

  mkdirSync(OUTPUT_DIR, { recursive: true });
  copyTree(appDir, join(OUTPUT_DIR, "app"));
  if (existsSync(shotsDir)) copyTree(shotsDir, join(OUTPUT_DIR, "screenshots"));

  const dossier = buildDossier(OUTPUT_DIR, DOSSIER_CAPS);
  writeFileSync(join(OUTPUT_DIR, "dossier.json"), dossier);
  chmodSync(join(OUTPUT_DIR, "dossier.json"), 0o644);
  openPermissions(OUTPUT_DIR);

  const shotCount = existsSync(shotsDir) ? readdirSync(shotsDir).filter((n) => !n.startsWith(".")).length : 0;
  if (shotCount > 4) fail("too many screenshots: " + shotCount + " (at most 4)");
  console.log(
    "dealhound: wrote " + OUTPUT_DIR + " (" + countEntries(join(OUTPUT_DIR, "app")) + " app entries, " +
    shotCount + " screenshots, dossier " + dossier.length + " bytes)",
  );
}

main();
