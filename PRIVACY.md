# 隐私政策 / Privacy Policy

生效日期：2026-12-15

## 中文

“Clash 全局代理”（以下简称“本扩展”）是一个用于设置浏览器代理的本地工具。

### 1. 我们不收集个人数据

本扩展不会收集、上传、出售或共享任何个人数据，包括但不限于：

- 浏览历史、访问的网址或网页内容
- 搜索记录、表单内容、账号、密码或 Cookie
- 设备标识符、位置信息或广告标识符
- 崩溃报告、使用统计或遥测数据

本扩展不包含分析 SDK、广告 SDK，也不加载任何远程代码。

### 2. 仅在本机保存配置

为了记住你的设置，本扩展使用 `chrome.storage.local` 在浏览器本地保存：

- 代理协议（HTTP、HTTPS、SOCKS4、SOCKS5）
- 代理主机与端口
- 本地地址绕过开关
- 额外的绕过规则
- 代理开启或关闭状态

这些数据只保存在当前浏览器配置中，不会发送到任何服务器。卸载扩展后，浏览器会删除这些本地数据。

### 3. 代理流量

当你开启本扩展时，浏览器会把网络请求发送到你指定的代理端点，默认是 `127.0.0.1:7890`。该端点通常由你自行安装的 Clash 或兼容代理软件提供。

本扩展只负责写入和清除浏览器代理设置。它不记录、不解析、不修改、不上传经过代理的流量。代理软件如何处理流量，取决于该软件自身的配置和隐私政策。

### 4. 权限用途

- `proxy`：设置或清除浏览器的固定代理配置。
- `storage`：在本机保存代理地址、绕过规则和开关状态。

本扩展不申请主机权限，不注入网页脚本，不读取网页 DOM。

### 5. 第三方服务

本扩展不连接任何第三方分析、广告或数据服务，也不使用 Google API 或 Google 用户数据。

### 6. 数据出售与共享

本扩展不出售、出租或共享用户数据。

### 7. 政策变更

如果本政策发生变更，更新后的版本会发布在本页面，并修改页面顶部的生效日期。

### 8. 联系方式

如有隐私相关问题，请通过 GitHub Issues 联系：

https://github.com/yuzl1/clash-proxy-extension/issues

## English

Effective date: 2026-12-15

Clash Global Proxy ("the Extension") is a local browser proxy configuration tool.

The Extension does not collect, upload, sell, or share personal data. It does not access browsing history, page content, search queries, credentials, cookies, device identifiers, location data, or advertising identifiers. It contains no analytics, advertising SDKs, telemetry, or remote code.

The Extension stores only the user's proxy scheme, host, port, bypass rules, and on/off preference in `chrome.storage.local`. This data stays in the current browser profile and is not transmitted to any server.

When enabled, browser requests are sent to the proxy endpoint selected by the user, by default `127.0.0.1:7890`, typically provided by a locally installed Clash-compatible client. The Extension does not inspect, log, modify, or upload proxied traffic.

Permissions:

- `proxy`: set and clear the browser's fixed proxy configuration.
- `storage`: save the proxy endpoint, bypass rules, and enabled state locally.

The Extension requests no host permissions and does not inject content scripts. It does not use Google APIs or Google user data, and it does not sell or share user data.

Contact: https://github.com/yuzl1/clash-proxy-extension/issues
