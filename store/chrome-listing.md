# Chrome Web Store 提交资料

更新日期：2026-12-15

## 基本信息

| 字段 | 内容 |
| --- | --- |
| 扩展名称 | `Clash 全局代理 - 浏览器代理开关` |
| 默认语言 | 简体中文（zh-CN） |
| 类别 | 开发者工具（Developer Tools） |
| 版本 | `1.0.1` |
| 定价 | 免费 |
| 主页 | `https://github.com/yuzl1/clash-proxy-extension` |
| 支持 | `https://github.com/yuzl1/clash-proxy-extension/issues` |
| 隐私政策 | `https://yuzl1.github.io/clash-proxy-extension/privacy.html` |

> 名称中保留“Clash”仅用于说明兼容的本地代理类型。本扩展是独立项目，与 Clash 及其开发团队无隶属关系。

## 简短说明

> 一键将 Chrome 全部浏览器流量交给本机 Clash 或兼容 HTTP/SOCKS 代理，支持端口、协议与绕过规则配置，不修改系统代理。

## 详细说明（可直接粘贴）

```text
Clash 全局代理是一个专注浏览器代理切换的轻量扩展。

开启后，Chrome 会把全部网站请求发送到你指定的本机代理端点，默认 127.0.0.1:7890。最终走直连、规则还是全局节点，由 Clash 自身的模式决定。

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
这里的“全局”指当前 Chrome 浏览器配置下的全部网站请求，不是操作系统全局代理。本扩展不会修改 macOS / Windows 系统代理，也不会改变 Clash 的分流模式。如果希望电脑上的其他应用也走代理，请在 Clash 中开启系统代理或 TUN 模式。

隐私
代理配置仅保存在本机 chrome.storage.local。扩展不读取网页内容、不收集浏览历史、不包含统计、广告或远程代码。详细说明请查看隐私政策。

免责声明
本扩展为独立工具，与 Clash 及其开发团队无隶属关系，也不提供代理节点或订阅服务。
```

## 单一用途说明

英文（Chrome 表单建议填写）：

```text
Route the browser's proxy configuration to a user-specified local Clash endpoint and let the user turn that proxy on or off.
```

中文：

```text
将浏览器代理设置指向用户指定的本机 Clash 端点，并允许用户开启或关闭该代理。
```

## 权限说明

| 权限 | 提交文案 |
| --- | --- |
| `proxy` | `The proxy permission is required to set and clear the browser's fixed proxy configuration. This is the extension's only core function. The extension does not inspect traffic.` |
| `storage` | `The storage permission is used only to remember the user's proxy scheme, host, port, bypass rules, and on/off state in chrome.storage.local, so settings survive popup closure and browser restart.` |

补充说明：

- 不申请 `host_permissions`。
- 没有内容脚本，不读取网页 DOM。
- 不加载远程代码，不使用 `eval`。
- 不访问浏览历史、Cookie、标签页内容或剪贴板。

## 审核测试步骤

1. 安装扩展后点击工具栏图标，默认显示协议 `HTTP`、主机 `127.0.0.1`、端口 `7890`。
2. 点击右侧总开关。弹窗状态应从“已关闭”变为“运行中”。
3. 打开 `chrome://extensions/`，找到本扩展，点击“Service Worker”打开开发者工具，执行：

   ```js
   chrome.proxy.settings.get({ incognito: false }).then(console.log)
   ```

   应看到 `mode: "fixed_servers"`、`levelOfControl: "controlled_by_this_extension"`，以及 `singleProxy` 为 `http / 127.0.0.1 / 7890`。

4. 再次点击总开关，弹窗显示“已关闭”，上述 `mode` 应恢复为 `system`。
5. 修改端口后点击“应用配置”，再次读取代理设置，端口应同步更新。

审核环境没有运行 Clash 时，开启代理后网页请求失败属于预期行为；代理配置本身仍应显示为“运行中”。安装并监听 `127.0.0.1:7890` 的任意 HTTP 代理即可完成真实联网验证。

## 商店素材

| 素材 | 文件 | 尺寸 |
| --- | --- | --- |
| 商店图标 | `store/assets/chrome-icon-128.png` | 128×128 |
| 截图 1 | `store/assets/screenshot-1280x800.png` | 1280×800 |

Chrome 至少需要 1 张截图。当前截图展示了扩展开启后的真实弹窗界面与主要能力。

## 隐私实践表单

详见 [`chrome-privacy.md`](chrome-privacy.md)。
