import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { resolve, join } from "node:path";
import { buildCampus } from "./adapter.mjs";
import { createHome } from "../../app/campus/home.mjs";
import { createAirPanel, airIndex } from "../../app/campus/air.mjs";

const [input, output] = process.argv.slice(2);
if (!input || !output || resolve(input) === resolve(output)) {
  throw Error("Usage: node scripts/campus/build.mjs v73-directory new-directory");
}
const read = path => readFileSync(path, "utf8");
const src = Object.fromEntries(["app.css", "app.js", "worker.mjs"].map(name => [name, read(join(input, name))]));
const css = ["home", "portal"].map(name => read(new URL("../../app/campus/" + name + ".css", import.meta.url))).join("\n");
const built = buildCampus(src, { createHome, createAirPanel, airIndex }, css);
mkdirSync(output, { recursive: true });
for (const [name, text] of Object.entries(built)) writeFileSync(join(output, name), text);
for (const name of ["bundle-HALLDATA72.js", "bundle-HALL3D72.js"]) {
  writeFileSync(join(output, name), read(join(input, name)));
}
