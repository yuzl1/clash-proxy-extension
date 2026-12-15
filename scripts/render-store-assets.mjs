import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(scriptDir, "..");
const assetDir = path.join(root, "store", "assets");
const manifest = JSON.parse(fs.readFileSync(path.join(root, "manifest.json"), "utf8"));

const chromeCandidates = [
  process.env.CHROME_BIN,
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
  "/usr/bin/chromium-browser"
].filter(Boolean);

const chromeBin = chromeCandidates.find((candidate) => fs.existsSync(candidate));

if (!chromeBin) {
  throw new Error(
    "Chrome or Edge was not found. Set CHROME_BIN to a Chromium-based browser executable."
  );
}

fs.mkdirSync(assetDir, { recursive: true });

const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "clash-proxy-store-"));

function copyRuntimeFiles(destination) {
  const files = [
    "popup.html",
    "popup.css",
    "popup.js",
    "shared.js"
  ];

  for (const file of files) {
    fs.copyFileSync(path.join(root, file), path.join(destination, file));
  }

  fs.cpSync(path.join(root, "icons"), path.join(destination, "icons"), {
    recursive: true
  });
}

function screenshot(htmlPath, outputPath, width, height) {
  execFileSync(chromeBin, [
    "--headless=new",
    "--disable-gpu",
    "--hide-scrollbars",
    "--no-first-run",
    "--no-default-browser-check",
    "--force-device-scale-factor=1",
    `--window-size=${width},${height}`,
    "--virtual-time-budget=2500",
    `--screenshot=${outputPath}`,
    `file://${htmlPath}`
  ], {
    stdio: "pipe"
  });

  const buffer = fs.readFileSync(outputPath);
  const actualWidth = buffer.readUInt32BE(16);
  const actualHeight = buffer.readUInt32BE(20);

  if (actualWidth !== width || actualHeight !== height) {
    throw new Error(
      `${path.basename(outputPath)} is ${actualWidth}x${actualHeight}, expected ${width}x${height}`
    );
  }
}

function readDataUri(filePath) {
  return `data:image/png;base64,${fs.readFileSync(filePath).toString("base64")}`;
}

function pageShell(width, height, body) {
  return `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <style>
    * { box-sizing: border-box; }
    html, body {
      width: ${width}px;
      height: ${height}px;
      margin: 0;
      overflow: hidden;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC",
        "Hiragino Sans GB", "Microsoft YaHei", sans-serif;
    }
    body {
      color: #f4f8fb;
      background:
        radial-gradient(circle at 78% 5%, rgba(45, 212, 191, 0.2), transparent 32%),
        radial-gradient(circle at 5% 85%, rgba(14, 116, 144, 0.18), transparent 36%),
        linear-gradient(135deg, #07111d 0%, #081826 52%, #061b1c 100%);
    }
    .grid {
      position: absolute;
      inset: 0;
      opacity: 0.28;
      background-image:
        linear-gradient(rgba(148, 163, 184, 0.08) 1px, transparent 1px),
        linear-gradient(90deg, rgba(148, 163, 184, 0.08) 1px, transparent 1px);
      background-size: 48px 48px;
      mask-image: linear-gradient(110deg, #000 0%, transparent 62%);
    }
    .glow {
      position: absolute;
      border-radius: 999px;
      filter: blur(1px);
    }
    .eyebrow {
      display: inline-flex;
      align-items: center;
      gap: 10px;
      margin: 0 0 22px;
      padding: 9px 14px;
      border: 1px solid rgba(94, 234, 212, 0.24);
      border-radius: 999px;
      color: #99f6e4;
      background: rgba(13, 148, 136, 0.1);
      font-size: 15px;
      font-weight: 650;
      letter-spacing: 0.08em;
    }
    .eyebrow i {
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: #2dd4bf;
      box-shadow: 0 0 14px #2dd4bf;
    }
    h1 {
      margin: 0;
      font-size: 62px;
      line-height: 1.08;
      letter-spacing: -0.045em;
      font-weight: 800;
    }
    h1 em {
      color: #5eead4;
      font-style: normal;
    }
    .lead {
      margin: 22px 0 0;
      color: #9fb3c8;
      font-size: 21px;
      line-height: 1.65;
    }
    .chips {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
      margin-top: 30px;
    }
    .chip {
      padding: 10px 14px;
      border: 1px solid rgba(148, 163, 184, 0.2);
      border-radius: 999px;
      color: #c9d8e6;
      background: rgba(15, 29, 46, 0.76);
      font-size: 15px;
      font-weight: 600;
    }
    .chip strong { color: #5eead4; }
    .footnote {
      margin: 26px 0 0;
      color: #647b91;
      font-size: 14px;
    }
    .popup-wrap {
      position: absolute;
      border-radius: 26px;
      padding: 10px;
      background: linear-gradient(145deg, rgba(94, 234, 212, 0.4), rgba(15, 29, 46, 0.1));
      box-shadow:
        0 40px 100px rgba(0, 0, 0, 0.55),
        0 0 80px rgba(20, 184, 166, 0.12);
    }
    .popup-wrap img {
      display: block;
      width: 100%;
      border-radius: 18px;
    }
  </style>
</head>
<body>
  <div class="grid"></div>
  ${body}
</body>
</html>`;
}

function renderPopup() {
  const popupDir = path.join(tempDir, "popup");
  fs.mkdirSync(popupDir, { recursive: true });
  copyRuntimeFiles(popupDir);

  const popupHtml = fs.readFileSync(path.join(popupDir, "popup.html"), "utf8");
  const mock = `  <script>
    window.chrome = {
      runtime: {
        getManifest: () => ({ version: ${JSON.stringify(manifest.version)} }),
        sendMessage: async (message) => {
          if (message.type === "GET_STATE") {
            return {
              ok: true,
              state: {
                config: {
                  scheme: "http",
                  host: "127.0.0.1",
                  port: 7890,
                  bypassLocal: true,
                  bypassList: "",
                  enabled: true
                },
                actual: {
                  effective: true,
                  controlledByOther: false,
                  notControllable: false,
                  mode: "fixed_servers",
                  proxy: { scheme: "http", host: "127.0.0.1", port: 7890 }
                }
              }
            };
          }
          return { ok: false, error: "Preview mode" };
        }
      }
    };
  </script>
`;

  fs.writeFileSync(
    path.join(popupDir, "popup.html"),
    popupHtml.replace(
      '  <script src="shared.js"></script>',
      `${mock}  <script src="shared.js"></script>`
    )
  );

  const popupPath = path.join(tempDir, "popup-2x.png");

  execFileSync(chromeBin, [
    "--headless=new",
    "--disable-gpu",
    "--hide-scrollbars",
    "--no-first-run",
    "--no-default-browser-check",
    "--force-device-scale-factor=2",
    "--window-size=392,600",
    "--virtual-time-budget=2500",
    `--screenshot=${popupPath}`,
    `file://${path.join(popupDir, "popup.html")}`
  ], {
    stdio: "pipe"
  });

  const buffer = fs.readFileSync(popupPath);

  if (buffer.readUInt32BE(16) !== 784 || buffer.readUInt32BE(20) !== 1200) {
    throw new Error("Popup preview did not render at 784x1200");
  }

  return popupPath;
}

const popupPath = renderPopup();
const popupUri = readDataUri(popupPath);
const iconUri = readDataUri(path.join(root, "icons", "icon128.png"));

const chromeShot = pageShell(1280, 800, `
  <section style="position:absolute;left:82px;top:92px;width:650px">
    <p class="eyebrow"><i></i>CLASH BROWSER PROXY</p>
    <h1>一键接管<br>整个<em>浏览器</em></h1>
    <p class="lead">全部网页请求交给本机 Clash，<br>由你熟悉的规则与节点决定出口。</p>
    <div class="chips">
      <span class="chip"><strong>ON</strong> 一键开关</span>
      <span class="chip">HTTP / HTTPS</span>
      <span class="chip">SOCKS4 / SOCKS5</span>
      <span class="chip">本地保存</span>
    </div>
    <p class="footnote">仅修改浏览器代理，不修改系统代理，不读取网页内容。</p>
  </section>
  <div class="popup-wrap" style="right:76px;top:46px;width:472px">
    <img src="${popupUri}" alt="">
  </div>
`);

fs.writeFileSync(path.join(tempDir, "screenshot-1280x800.html"), chromeShot);
screenshot(
  path.join(tempDir, "screenshot-1280x800.html"),
  path.join(assetDir, "screenshot-1280x800.png"),
  1280,
  800
);

const edgeLarge = pageShell(1400, 560, `
  <section style="position:absolute;left:76px;top:94px;width:740px">
    <p class="eyebrow"><i></i>MICROSOFT EDGE · MANIFEST V3</p>
    <h1 style="font-size:58px">让 Edge 的全部流量<br>走本机 <em>Clash</em></h1>
    <p class="lead" style="margin-top:18px">打开开关即接管浏览器代理，关闭后恢复原有设置。</p>
    <div class="chips" style="margin-top:24px">
      <span class="chip">支持 HTTP / SOCKS5</span>
      <span class="chip">重启自动恢复</span>
      <span class="chip">无主机权限</span>
    </div>
  </section>
  <div class="popup-wrap" style="right:100px;top:22px;width:336px">
    <img src="${popupUri}" alt="">
  </div>
`);

fs.writeFileSync(path.join(tempDir, "edge-large-1400x560.html"), edgeLarge);
screenshot(
  path.join(tempDir, "edge-large-1400x560.html"),
  path.join(assetDir, "edge-large-1400x560.png"),
  1400,
  560
);

const edgeSmall = pageShell(440, 280, `
  <div style="position:absolute;inset:0;display:flex;flex-direction:column;justify-content:center;padding:0 34px">
    <div style="display:flex;align-items:center;gap:16px">
      <img src="${iconUri}" alt="" style="width:72px;height:72px;border-radius:18px;box-shadow:0 10px 30px rgba(0,0,0,.4)">
      <div>
        <div style="font-size:27px;font-weight:800;letter-spacing:-.03em">Clash 全局代理</div>
        <div style="margin-top:7px;color:#8ea3bb;font-size:14px">Chrome / Edge 浏览器代理控制</div>
      </div>
    </div>
    <div style="display:flex;gap:9px;margin-top:26px">
      <span class="chip" style="padding:7px 11px;font-size:12px">一键开关</span>
      <span class="chip" style="padding:7px 11px;font-size:12px">本机 7890</span>
      <span class="chip" style="padding:7px 11px;font-size:12px">隐私优先</span>
    </div>
    <div style="margin-top:18px;color:#5eead4;font-size:12px;letter-spacing:.12em;font-weight:700">ALL BROWSER TRAFFIC → CLASH</div>
  </div>
`);

fs.writeFileSync(path.join(tempDir, "edge-small-440x280.html"), edgeSmall);
screenshot(
  path.join(tempDir, "edge-small-440x280.html"),
  path.join(assetDir, "edge-small-440x280.png"),
  440,
  280
);

fs.rmSync(tempDir, { recursive: true, force: true });

console.log(`Store artwork written to ${path.relative(root, assetDir)}`);
