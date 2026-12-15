import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(scriptDir, "..");
const manifestPath = path.join(root, "manifest.json");
const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));

assert.equal(manifest.manifest_version, 3, "manifest_version must be 3");
assert.ok(manifest.name && manifest.name.length <= 45, "name must be 45 characters or less");
assert.ok(
  manifest.description && manifest.description.length <= 132,
  "description must be 132 characters or less"
);
assert.equal(manifest.author, "yuzl");
assert.equal(
  manifest.homepage_url,
  "https://github.com/yuzl1/clash-proxy-extension"
);
assert.equal(manifest.background.service_worker, "background.js");
assert.equal(manifest.action.default_popup, "popup.html");
assert.ok(manifest.permissions.includes("proxy"), "proxy permission is required");
assert.ok(manifest.permissions.includes("storage"), "storage permission is required");
assert.equal(manifest.host_permissions, undefined, "no host permissions are needed");
assert.equal(manifest.content_scripts, undefined, "no content scripts are needed");

const runtimeFiles = [
  manifest.background.service_worker,
  manifest.action.default_popup,
  "popup.css",
  "popup.js",
  "shared.js",
  ...Object.values(manifest.icons)
];

for (const relativePath of new Set(runtimeFiles)) {
  assert.ok(
    fs.existsSync(path.join(root, relativePath)),
    `missing runtime file: ${relativePath}`
  );
}

for (const script of ["background.js", "shared.js", "popup.js"]) {
  execFileSync(process.execPath, ["--check", path.join(root, script)], {
    stdio: "pipe"
  });
}

for (const size of [16, 32, 48, 128]) {
  const iconPath = path.join(root, "icons", `icon${size}.png`);
  const buffer = fs.readFileSync(iconPath);
  assert.equal(buffer.subarray(1, 4).toString("ascii"), "PNG", `${iconPath} is not a PNG`);
  assert.equal(buffer.readUInt32BE(16), size, `${iconPath} has the wrong width`);
  assert.equal(buffer.readUInt32BE(20), size, `${iconPath} has the wrong height`);
}

const storeAssets = [
  ["chrome-icon-128.png", 128, 128],
  ["edge-icon-300.png", 300, 300],
  ["screenshot-1280x800.png", 1280, 800],
  ["edge-small-440x280.png", 440, 280],
  ["edge-large-1400x560.png", 1400, 560]
];

for (const [name, width, height] of storeAssets) {
  const assetPath = path.join(root, "store", "assets", name);
  assert.ok(fs.existsSync(assetPath), `missing store asset: ${name}`);
  const buffer = fs.readFileSync(assetPath);
  assert.equal(buffer.subarray(1, 4).toString("ascii"), "PNG", `${name} is not a PNG`);
  assert.equal(buffer.readUInt32BE(16), width, `${name} has the wrong width`);
  assert.equal(buffer.readUInt32BE(20), height, `${name} has the wrong height`);
}

for (const relativePath of [
  "docs/index.html",
  "docs/privacy.html",
  "docs/styles.css",
  "docs/icon128.png",
  "PRIVACY.md",
  "store/chrome-listing.md",
  "store/edge-listing.md",
  "store/release-checklist.md"
]) {
  assert.ok(
    fs.existsSync(path.join(root, relativePath)),
    `missing release document: ${relativePath}`
  );
}

const sharedSource = fs.readFileSync(path.join(root, "shared.js"), "utf8");
const context = {};
vm.createContext(context);
vm.runInContext(sharedSource, context);
const configApi = context.ClashProxyConfig;

assert.ok(configApi, "shared config API was not exported");
assert.equal(configApi.DEFAULT_CONFIG.host, "127.0.0.1");
assert.equal(configApi.DEFAULT_CONFIG.port, 7890);
assert.equal(configApi.DEFAULT_CONFIG.bypassLocal, true);

const config = configApi.validateConfig({
  scheme: "http",
  host: "127.0.0.1",
  port: "7890",
  bypassLocal: true,
  bypassList: "*.corp.local\n10.0.0.8"
});
const proxyValue = configApi.buildProxyValue(config);

assert.equal(proxyValue.mode, "fixed_servers");
assert.equal(proxyValue.rules.singleProxy.scheme, "http");
assert.equal(proxyValue.rules.singleProxy.host, "127.0.0.1");
assert.equal(proxyValue.rules.singleProxy.port, 7890);
assert.ok(proxyValue.rules.bypassList.includes("<local>"));
assert.ok(proxyValue.rules.bypassList.includes("*.corp.local"));
assert.ok(proxyValue.rules.bypassList.includes("10.0.0.8"));
assert.throws(
  () => configApi.validateConfig({ scheme: "http", host: "127.0.0.1", port: "70000" }),
  /1-65535/
);
assert.throws(
  () => configApi.validateConfig({ scheme: "http", host: "http://127.0.0.1", port: "7890" }),
  /不要包含/
);

const popupHtml = fs.readFileSync(path.join(root, "popup.html"), "utf8");
assert.ok(
  popupHtml.indexOf('src="shared.js"') < popupHtml.indexOf('src="popup.js"'),
  "shared.js must load before popup.js"
);

console.log("Extension validation passed.");
console.log(`Manifest: ${manifest.name} v${manifest.version}`);
console.log(`Runtime files: ${new Set(runtimeFiles).size}`);
