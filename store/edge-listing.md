# Microsoft Edge Add-ons 提交资料

更新日期：2026-12-15

## 基本信息

| 字段 | 内容 |
| --- | --- |
| 扩展名称 | `Clash 全局代理 - 浏览器代理开关` |
| 默认语言 | 简体中文（zh-CN） |
| 类别 | 开发者工具（Developer tools） |
| 版本 | `1.0.1` |
| 定价 | 免费 |
| 年龄分级 | 所有年龄（Everyone） |
| 网站 | `https://github.com/yuzl1/clash-proxy-extension` |
| 支持 | `https://github.com/yuzl1/clash-proxy-extension/issues` |
| 隐私政策 | `https://yuzl1.github.io/clash-proxy-extension/privacy.html` |

## 简短说明

```text
一键将 Edge 全部浏览器流量交给本机 Clash 或兼容 HTTP/SOCKS 代理，支持端口、协议与绕过规则配置，不修改系统代理。
```

## 详细说明（可直接粘贴）

```text
Clash 全局代理是一个专注浏览器代理切换的轻量扩展，适用于 Microsoft Edge。

开启后，Edge 会把全部网站请求发送到你指定的本机代理端点，默认 127.0.0.1:7890。最终走直连、规则还是全局节点，由 Clash 自身的模式决定。

主要功能
• 一键开启或关闭浏览器代理
• 支持 HTTP、HTTPS、SOCKS4、SOCKS5
• 自定义代理主机与端口
• 默认绕过 localhost、127.0.0.1、::1 与 .local 主机名
• 支持额外绕过域名或 IP
• 浏览器重启后自动恢复上次状态
• 检测其他代理扩展或企业策略冲突

使用前请先安装并启动 Clash（或兼容代理软件），确认 HTTP / Mixed 端口与扩展中的端口一致。Clash Verge 等客户端的默认端口可能是 7897，请按实际情况修改。

关于“全局”
这里的“全局”指当前 Edge 浏览器配置下的全部网站请求，不是操作系统全局代理。本扩展不会修改 macOS / Windows 系统代理，也不会改变 Clash 的分流模式。如果希望电脑上的其他应用也走代理，请在 Clash 中开启系统代理或 TUN 模式。

隐私
代理配置仅保存在本机 chrome.storage.local。扩展不读取网页内容、不收集浏览历史、不包含统计、广告或远程代码。详细说明请查看隐私政策。

免责声明
本扩展为独立工具，与 Clash 及其开发团队无隶属关系，也不提供代理节点或订阅服务。
```

## 支持的语言

- 简体中文（主要）
- 英文（界面暂无完整英文翻译，商店说明可提供英文摘要）

## 权限申请理由

| 权限 | 提交文案 |
| --- | --- |
| `proxy` | `Required to apply and clear the browser's fixed proxy configuration. This is the extension's primary and only core function. No traffic is inspected.` |
| `storage` | `Used only to save the proxy scheme, host, port, bypass rules, and enabled state locally in chrome.storage.local.` |

没有主机权限、内容脚本、远程代码、分析或广告 SDK。

## 审核测试步骤

1. 安装后打开扩展弹窗，默认值为 `HTTP / 127.0.0.1 / 7890`。
2. 点击总开关，状态变为“运行中”。
3. 打开 `edge://extensions/`，进入本扩展的 Service Worker 开发者工具，执行：

   ```js
   chrome.proxy.settings.get({ incognito: false }).then(console.log)
   ```

   应看到 `mode: "fixed_servers"`、`levelOfControl: "controlled_by_this_extension"`，以及 `singleProxy` 为 `http / 127.0.0.1 / 7890`。

4. 再次点击总开关，状态变为“已关闭”，代理模式恢复为 `system`。
5. 修改端口并点击“应用配置”，代理设置中的端口应同步更新。

没有本地代理服务时，开启后网页无法访问属于预期行为；扩展的代理配置状态仍可正常验证。

## 商店素材

| 素材 | 文件 | 尺寸 | 用途 |
| --- | --- | --- | --- |
| 商店图标 | `store/assets/edge-icon-300.png` | 300×300 | Edge 列表图标 |
| 截图 1 | `store/assets/screenshot-1280x800.png` | 1280×800 | 商店截图 |
| 小宣传图 | `store/assets/edge-small-440x280.png` | 440×280 | 小型促销磁贴 |
| 大宣传图 | `store/assets/edge-large-1400x560.png` | 1400×560 | 大型促销磁贴 |

## 隐私表单

详见 [`edge-privacy.md`](edge-privacy.md)。
