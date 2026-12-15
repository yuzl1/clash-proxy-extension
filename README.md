# Clash 全局代理

一个零依赖的 Chrome / Edge Manifest V3 扩展。开启后，浏览器会把全部请求交给本机 Clash，再由 Clash 的「规则 / 全局 / 直连」模式决定最终出口。

![扩展界面](store/assets/screenshot-1280x800.png)

## 功能

- 一键开启或关闭浏览器代理
- 默认连接 `127.0.0.1:7890`（Clash HTTP / Mixed 端口）
- 支持 HTTP、HTTPS、SOCKS4、SOCKS5
- 默认绕过 `localhost`、`127.0.0.1`、`::1` 和 `.local` 主机名
- 支持额外绕过域名或 IP
- 配置保存在本机，浏览器重启后自动恢复
- 检测其他代理扩展或企业策略冲突
- 与 Chrome、Edge 共用同一份扩展代码

## 下载与安装

### 商店版本

Chrome Web Store 与 Microsoft Edge Add-ons 的上架资料已经准备，但尚未使用开发者账号提交审核。审核通过后会在这里补充商店链接。

### 本地安装

从 [Releases](https://github.com/yuzl1/clash-proxy-extension/releases/latest) 下载 ZIP，解压后：

**Chrome**

1. 打开 `chrome://extensions/`
2. 开启右上角「开发者模式」
3. 点击「加载已解压的扩展程序」
4. 选择解压后包含 `manifest.json` 的目录

**Edge**

1. 打开 `edge://extensions/`
2. 开启左侧「开发人员模式」
3. 点击「加载解压缩的扩展」
4. 选择解压后包含 `manifest.json` 的目录

安装后固定工具栏图标，点击即可打开控制面板。

## 使用

1. 启动 Clash，确认 HTTP / Mixed 代理已经监听在本机端口。
2. 点击扩展图标，端口默认是 `7890`。如果你使用 Clash Verge 等默认端口为 `7897` 的客户端，请修改端口。
3. 点击右侧总开关，状态显示「运行中」即表示全部浏览器请求已交给 Clash。
4. 修改主机、端口或绕过规则后，点击「应用配置」。

关闭扩展不会关闭 Clash，只会清除本扩展写入的浏览器代理，恢复浏览器原来的系统代理设置。

## 关于「全局」

扩展的「全局」指接管当前浏览器配置下的全部网站请求。它不能修改 macOS / Windows 的系统代理，也不能改变 Clash 自身的分流策略：

- 想让浏览器全部流量进入 Clash，但由 Clash 规则分流：保持 Clash 为「规则」模式。
- 想强制所有流量走代理节点：在 Clash 中切换为「全局」模式。
- 想让电脑上其他应用也走代理：请在 Clash 中开启系统代理或 TUN 模式，这不是浏览器扩展的能力范围。

代理设置会应用于普通窗口；未单独覆盖代理的隐身窗口会继承该设置。

## 常见问题

**显示「被占用」**

另一个代理扩展（例如 SwitchyOmega）正在控制浏览器代理。关闭冲突扩展后，重新点击本插件开关。

**显示「受限制」**

浏览器代理被企业策略或设备管理策略锁定，个人扩展无法修改。

**开启后网页打不开**

检查 Clash 是否正在运行、端口是否正确，以及 Clash 的 HTTP / Mixed 端口是否监听在 `127.0.0.1`。SOCKS 端口和 HTTP 端口不是同一个，混合端口则两者都支持。

**关闭后仍走代理**

说明 Clash 的系统代理仍然开启，或还有另一个代理扩展在工作。本扩展关闭时只清除自己写入的浏览器代理。

## 权限与隐私

- `proxy`：修改浏览器代理设置。
- `storage`：在本机保存代理地址和开关状态。

扩展没有主机权限，不读取网页内容，不注入脚本，也不发送任何配置或统计数据。完整说明见 [隐私政策](docs/privacy.html) 与 [PRIVACY.md](PRIVACY.md)。

公共隐私政策地址：

https://yuzl1.github.io/clash-proxy-extension/privacy.html

## 开发与打包

```bash
npm run check       # 校验 manifest、脚本、图标和代理规则
npm run store:assets # 重新生成商店截图与宣传图
npm run pack        # 生成 Chrome / Edge ZIP、CRX3 和 SHA-256
npm run release     # 校验 + 素材 + 打包
```

产物：

```text
dist/chrome/clash-proxy-extension-1.0.1.zip
dist/edge/clash-proxy-extension-1.0.1.zip
dist/crx/clash-proxy-extension-1.0.1.crx
dist/SHA256SUMS
```

商店上传使用 ZIP。CRX 使用仓库外的私钥签名，默认路径为：

```text
~/.config/clash-proxy-extension/signing-key.pem
```

该私钥必须单独备份，不能提交到 Git。Chrome 默认禁止在商店外安装 CRX；普通用户应使用商店版本，或在开发者模式下加载解压目录。

## 上架资料

- [Chrome Web Store 提交资料](store/chrome-listing.md)
- [Chrome 隐私表单](store/chrome-privacy.md)
- [Edge Add-ons 提交资料](store/edge-listing.md)
- [Edge 隐私表单](store/edge-privacy.md)
- [商店素材清单](store/asset-manifest.md)
- [发布清单](store/release-checklist.md)

## 测试状态

- `npm run check` 通过。
- 已在 macOS 的 Edge 独立配置中验证代理写入、关闭恢复和浏览器重启自动恢复。
- Chrome 与 Edge 共用同一套 Manifest V3 代码；正式上架前仍建议在目标浏览器版本完成一次人工回归。

## 安全

安全问题请通过 GitHub 私密漏洞报告提交，详见 [SECURITY.md](SECURITY.md)。

## 许可证

[MIT](LICENSE)

## 免责声明

本扩展是独立工具，与 Clash 及其开发团队无隶属关系，不提供代理节点、订阅或任何网络服务。
