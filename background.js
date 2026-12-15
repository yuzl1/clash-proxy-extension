importScripts("shared.js");

const {
  STORAGE_KEY,
  DEFAULT_CONFIG,
  normalizeConfig,
  validateConfig,
  buildProxyValue,
  formatEndpoint
} = globalThis.ClashProxyConfig;

const PROXY_SCOPE = "regular";
let operationQueue = Promise.resolve();

function enqueue(task) {
  const run = operationQueue.then(task, task);
  operationQueue = run.catch(() => {});
  return run;
}

function errorMessage(error) {
  if (error instanceof Error) {
    return error.message;
  }
  return String(error || "未知错误");
}

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function loadConfig(persistDefaults) {
  const stored = await chrome.storage.local.get(STORAGE_KEY);
  const raw = stored[STORAGE_KEY];
  const config = normalizeConfig(raw || DEFAULT_CONFIG);

  if (persistDefaults && (!raw || JSON.stringify(raw) !== JSON.stringify(config))) {
    await chrome.storage.local.set({ [STORAGE_KEY]: config });
  }

  return config;
}

async function readActualProxy() {
  const setting = await chrome.proxy.settings.get({ incognito: false });
  const value = setting.value || {};
  const singleProxy = value.rules && value.rules.singleProxy;
  const levelOfControl = setting.levelOfControl || "unknown";

  return {
    mode: value.mode || "system",
    levelOfControl,
    effective: levelOfControl === "controlled_by_this_extension"
      && value.mode === "fixed_servers",
    controlledByOther: levelOfControl === "controlled_by_other_extensions",
    notControllable: levelOfControl === "not_controllable",
    proxy: singleProxy
      ? {
          scheme: singleProxy.scheme,
          host: singleProxy.host,
          port: singleProxy.port
        }
      : null
  };
}

async function getState() {
  const config = await loadConfig(true);
  const actual = await readActualProxy();
  return { config, actual };
}

async function applyProxy(config) {
  const value = buildProxyValue(config);
  await chrome.proxy.settings.set({
    scope: PROXY_SCOPE,
    value
  });
}

async function clearProxy() {
  await chrome.proxy.settings.clear({ scope: PROXY_SCOPE });
}

async function persistConfig(config) {
  await chrome.storage.local.set({ [STORAGE_KEY]: config });
}

async function updateConfig(patch) {
  const current = await loadConfig(true);
  const next = validateConfig({
    ...current,
    ...(patch || {}),
    enabled: current.enabled
  });

  if (next.enabled) {
    await applyProxy(next);
  }

  await persistConfig(next);
  await refreshBadge();
  return getState();
}

async function setEnabled(message) {
  const current = await loadConfig(true);
  const requested = message.enabled === true;
  const patched = normalizeConfig({
    ...current,
    ...(message.config || {}),
    enabled: requested
  });

  if (requested) {
    const next = validateConfig(patched);
    await applyProxy(next);
    await persistConfig(next);
  } else {
    await clearProxy();
    await persistConfig({ ...patched, enabled: false });
  }

  await refreshBadge();
  return getState();
}

async function setBadge(text, color, title) {
  await chrome.action.setBadgeText({ text });
  if (text && typeof chrome.action.setBadgeBackgroundColor === "function") {
    await chrome.action.setBadgeBackgroundColor({ color });
  }
  if (text && typeof chrome.action.setBadgeTextColor === "function") {
    await chrome.action.setBadgeTextColor({ color: "#ffffff" });
  }
  await chrome.action.setTitle({ title });
}

async function refreshBadge() {
  try {
    const config = await loadConfig(false);
    const actual = await readActualProxy();

    if (actual.effective) {
      await setBadge(
        "ON",
        "#0f9f8f",
        `Clash 全局代理：已开启（${formatEndpoint(config)}）`
      );
      return;
    }

    if (config.enabled && actual.controlledByOther) {
      await setBadge(
        "!",
        "#d97706",
        "Clash 全局代理：被其他扩展接管"
      );
      return;
    }

    if (config.enabled) {
      await setBadge(
        "!",
        "#d97706",
        "Clash 全局代理：配置未生效"
      );
      return;
    }

    await setBadge(
      "",
      "#64748b",
      actual.controlledByOther
        ? "Clash 全局代理：已关闭（其他扩展正在控制代理）"
        : "Clash 全局代理：已关闭"
    );
  } catch (error) {
    console.warn("无法刷新扩展状态", error);
    await setBadge("!", "#dc2626", "Clash 全局代理：状态读取失败");
  }
}

function matchesConfiguredProxy(actual, config) {
  if (!actual.proxy) {
    return false;
  }

  return actual.proxy.scheme === config.scheme
    && actual.proxy.host === config.host
    && Number(actual.proxy.port) === Number(config.port);
}

async function reconcileProxy() {
  const config = await loadConfig(true);
  let actual = await readActualProxy();

  if (actual.notControllable) {
    await delay(250);
    actual = await readActualProxy();
  }

  if (actual.controlledByOther || actual.notControllable) {
    await refreshBadge();
    return;
  }

  if (config.enabled && (!actual.effective || !matchesConfiguredProxy(actual, config))) {
    try {
      await applyProxy(config);
    } catch (error) {
      console.warn("恢复代理设置失败", error);
    }
  } else if (!config.enabled && actual.effective) {
    try {
      await clearProxy();
    } catch (error) {
      console.warn("清理残留代理设置失败", error);
    }
  }

  await refreshBadge();
}

chrome.runtime.onInstalled.addListener(() => {
  void enqueue(async () => {
    await loadConfig(true);
    await refreshBadge();
  });
});

chrome.runtime.onStartup.addListener(() => {
  void enqueue(reconcileProxy);
});

chrome.proxy.settings.onChange.addListener(() => {
  void refreshBadge();
});

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (!message || typeof message.type !== "string") {
    return false;
  }

  const task = enqueue(async () => {
    switch (message.type) {
      case "GET_STATE":
        await reconcileProxy();
        return getState();
      case "UPDATE_CONFIG":
        return updateConfig(message.config);
      case "SET_ENABLED":
        return setEnabled(message);
      default:
        throw new Error(`不支持的消息类型：${message.type}`);
    }
  });

  task
    .then((state) => sendResponse({ ok: true, state }))
    .catch((error) => sendResponse({
      ok: false,
      error: errorMessage(error)
    }));

  return true;
});

void enqueue(reconcileProxy);
