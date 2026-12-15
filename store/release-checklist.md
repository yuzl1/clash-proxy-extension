# 上架发布清单

更新日期：2026-12-15

## 1. 本地构建

```bash
npm run release
```

该命令会依次执行：

1. `npm run check`：校验 manifest、运行时文件、JavaScript 语法、图标尺寸与代理规则。
2. `npm run store:assets`：重新生成商店截图与宣传图。
3. `npm run pack`：生成 Chrome ZIP、Edge ZIP、CRX3 与 SHA-256 校验和。

产物：

```text
dist/chrome/clash-proxy-extension-1.0.1.zip
dist/edge/clash-proxy-extension-1.0.1.zip
dist/crx/clash-proxy-extension-1.0.1.crx
dist/SHA256SUMS
```

商店上传使用 ZIP，不使用 CRX。

## 2. 上传前检查

- [ ] `manifest.json` 版本号已递增。
- [ ] `npm run check` 通过。
- [ ] ZIP 内只包含运行时文件，不包含 `.git`、`dist`、脚本、文档或签名密钥。
- [ ] ZIP 解压后可直接加载为未打包扩展。
- [ ] Chrome 与 Edge 均能打开弹窗、开关代理、恢复代理。
- [ ] 截图、图标尺寸符合商店要求。
- [ ] 隐私政策 URL 返回 HTTP 200。
- [ ] GitHub Release 已附加 ZIP 与 CRX。
- [ ] 签名私钥未进入 Git、ZIP 或 Release。

## 3. Chrome Web Store

1. 使用已开启两步验证的 Google 账号注册 Chrome Web Store 开发者账号。
2. 支付一次性开发者注册费（以后台显示为准）。
3. 打开 <https://chrome.google.com/webstore/devconsole>。
4. 新建项目，上传 `dist/chrome/clash-proxy-extension-1.0.1.zip`。
5. 填写 [`chrome-listing.md`](chrome-listing.md) 中的名称、说明、类别、主页和支持链接。
6. 上传 `store/assets/chrome-icon-128.png` 与 `store/assets/screenshot-1280x800.png`。
7. 填写单一用途、权限理由和 [`chrome-privacy.md`](chrome-privacy.md) 中的数据使用表单。
8. 填写隐私政策 URL：
   `https://yuzl1.github.io/clash-proxy-extension/privacy.html`
9. 提交审核。审核通过后手动发布。

## 4. Microsoft Edge Add-ons

1. 使用 Microsoft 账号注册 Microsoft Partner Center / Edge 开发者账号。
2. 打开 <https://partner.microsoft.com/dashboard/microsoftedge/overview>。
3. 新建扩展项目，上传 `dist/edge/clash-proxy-extension-1.0.1.zip`。
4. 填写 [`edge-listing.md`](edge-listing.md) 中的名称、说明、类别、语言与支持信息。
5. 上传 300×300 图标、1280×800 截图、440×280 小磁贴与 1400×560 大磁贴。
6. 填写 [`edge-privacy.md`](edge-privacy.md) 中的隐私与权限说明。
7. 填写隐私政策 URL。
8. 提交认证。通过后发布。

## 5. 发布后

- 在 README 和 GitHub Release 中补充商店链接。
- 记录商店分配的扩展 ID。
- 后续版本先修改 `manifest.json` 的 `version`，再重新构建、打 tag、创建 Release。
- 商店更新仍需重新上传 ZIP 并提交审核。

## 6. CRX 说明

本地生成的 CRX3 使用仓库外的私钥签名：

```text
~/.config/clash-proxy-extension/signing-key.pem
```

该文件权限应为 `600`，必须单独备份，不能提交到 Git。Chrome 默认禁止在商店外安装 CRX；普通用户应使用商店版本，或在开发者模式下加载解压目录。CRX 主要用于自签名分发、企业策略或归档。

## 7. 当前状态

- 本地构建与校验已完成。
- 商店资料与素材已准备。
- 尚未使用开发者账号向 Chrome Web Store 或 Microsoft Edge Add-ons 提交审核。
