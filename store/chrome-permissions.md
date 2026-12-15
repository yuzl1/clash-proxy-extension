# Chrome 权限与单一用途说明

## 单一用途

```text
Route the browser's proxy configuration to a user-specified local Clash endpoint and let the user turn that proxy on or off.
```

## `proxy`

申请理由：

```text
The proxy permission is required to set and clear the browser's fixed proxy configuration. This is the extension's only core function. The extension does not inspect traffic.
```

实际使用位置：

- `background.js` 中的 `chrome.proxy.settings.set()`：开启或应用代理。
- `background.js` 中的 `chrome.proxy.settings.clear()`：关闭代理。
- `background.js` 中的 `chrome.proxy.settings.get()`：检测当前代理是否由本扩展控制。

## `storage`

申请理由：

```text
The storage permission is used only to remember the user's proxy scheme, host, port, bypass rules, and on/off state in chrome.storage.local, so settings survive popup closure and browser restart.
```

保存的字段：

- `scheme`
- `host`
- `port`
- `bypassLocal`
- `bypassList`
- `enabled`

## 未申请的权限

- 无 `host_permissions`
- 无 `tabs`
- 无 `webRequest`
- 无 `cookies`
- 无 `history`
- 无 `scripting`
- 无 `nativeMessaging`
- 无内容脚本

## 远程代码

无。所有 JavaScript 都包含在扩展包内，不加载 CDN、远程脚本、`eval` 或动态生成的代码。
