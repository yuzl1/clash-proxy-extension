import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(scriptDir, "..");
const version = JSON.parse(
  fs.readFileSync(path.join(root, "manifest.json"), "utf8")
).version;
const name = `clash-proxy-extension-${version}`;

const entries = [
  [`dist/chrome/${name}.zip`, `${name}-chrome.zip`],
  [`dist/edge/${name}.zip`, `${name}-edge.zip`],
  [`dist/crx/${name}.crx`, `${name}.crx`]
];

const lines = entries.map(([relativePath, assetName]) => {
  const hash = crypto.createHash("sha256")
    .update(fs.readFileSync(path.join(root, relativePath)))
    .digest("hex");
  return `${hash}  ${assetName}`;
});

fs.writeFileSync(
  path.join(root, "dist", "SHA256SUMS"),
  `${lines.join("\n")}\n`
);

console.log(lines.join("\n"));
