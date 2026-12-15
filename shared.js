(function initializeSharedConfig(root) {
  "use strict";

  const STORAGE_KEY = "clashProxyConfig";
  const DEFAULT_CONFIG = Object.freeze({
    version: 1,
    enabled: false,
    scheme: "http",
    host: "127.0.0.1",
    port: 7890,
    bypassLocal: true,
    bypassList: ""
  });

  const SCHEMES = Object.freeze(["http", "https", "socks4", "socks5"]);
  const LOCAL_BYPASS = Object.freeze([
    "localhost",
    "127.0.0.1",
    "::1",
    "<local>"
  ]);
  const SCHEME_LABELS = Object.freeze({
    http: "HTTP",
    https: "HTTPS",
    socks4: "SOCKS4",
    socks5: "SOCKS5"
  });

  function cleanHost(value) {
    let host = String(value ?? "").trim();
    if (host.startsWith("[") && host.endsWith("]")) {
      host = host.slice(1, -1);
    }
    return host;
  }

  function normalizeBypassList(value) {
    const source = Array.isArray(value) ? value.join(",") : String(value ?? "");
    const seen = new Set();
    const result = [];

    for (const entry of source.split(/[\n,]+/)) {
      const cleaned = entry.trim();
      if (!cleaned || seen.has(cleaned)) {
        continue;
      }
      seen.add(cleaned);
      result.push(cleaned);
    }

    return result.join(", ");
  }

  function normalizeConfig(input) {
    const raw = input && typeof input === "object" ? input : {};
    const rawPort = String(raw.port ?? "").trim();
    const port = /^\d+$/.test(rawPort) ? Number(rawPort) : DEFAULT_CONFIG.port;
    const scheme = SCHEMES.includes(raw.scheme) ? raw.scheme : DEFAULT_CONFIG.scheme;

    return {
      version: 1,
      enabled: raw.enabled === true,
      scheme,
      host: cleanHost(raw.host) || DEFAULT_CONFIG.host,
      port: Number.isInteger(port) && port >= 1 && port <= 65535
        ? port
        : DEFAULT_CONFIG.port,
      bypassLocal: raw.bypassLocal !== false,
      bypassList: normalizeBypassList(raw.bypassList)
    };
  }

  function validateConfig(input) {
    const raw = input && typeof input === "object" ? input : {};
    const host = cleanHost(raw.host);
    const portText = String(raw.port ?? "").trim();

    if (!SCHEMES.includes(raw.scheme)) {
      throw new Error("请选择有效的代理协议");
    }
    if (!host) {
      throw new Error("请填写代理主机");
    }
    if (/^[a-z][a-z0-9+.-]*:\/\//i.test(host)) {
      throw new Error("主机不要包含 http:// 或 socks5:// 前缀");
    }
    if (/[\s/?#]/.test(host)) {
      throw new Error("代理主机格式不正确");
    }
    if (!/^\d+$/.test(portText)) {
      throw new Error("端口必须是 1-65535 的数字");
    }

    const port = Number(portText);
    if (port < 1 || port > 65535) {
      throw new Error("端口必须在 1-65535 之间");
    }

    return normalizeConfig({
      ...raw,
      scheme: raw.scheme,
      host,
      port,
      bypassLocal: raw.bypassLocal !== false
    });
  }

  function buildBypassList(config) {
    const items = [];
    if (config.bypassLocal !== false) {
      items.push(...LOCAL_BYPASS);
    }
    items.push(...normalizeBypassList(config.bypassList).split(","));

    return [...new Set(
      items
        .map((entry) => entry.trim())
        .filter(Boolean)
    )];
  }

  function buildProxyValue(input) {
    const config = normalizeConfig(input);
    const rules = {
      singleProxy: {
        scheme: config.scheme,
        host: config.host,
        port: Number(config.port)
      }
    };
    const bypassList = buildBypassList(config);

    if (bypassList.length > 0) {
      rules.bypassList = bypassList;
    }

    return {
      mode: "fixed_servers",
      rules
    };
  }

  function formatEndpoint(config) {
    const host = cleanHost(config.host);
    const displayHost = host.includes(":") ? `[${host}]` : host;
    return `${displayHost}:${config.port}`;
  }

  function schemeLabel(scheme) {
    return SCHEME_LABELS[scheme] || String(scheme || "").toUpperCase();
  }

  root.ClashProxyConfig = Object.freeze({
    STORAGE_KEY,
    DEFAULT_CONFIG,
    SCHEMES,
    LOCAL_BYPASS,
    SCHEME_LABELS,
    normalizeConfig,
    validateConfig,
    buildBypassList,
    buildProxyValue,
    formatEndpoint,
    schemeLabel
  });
})(globalThis);
