const {
  validateConfig,
  formatEndpoint,
  schemeLabel
} = globalThis.ClashProxyConfig;

const refs = {};
let currentState = null;
let busy = false;
let dirty = false;
let toastTimer = 0;

document.addEventListener("DOMContentLoaded", () => {
  cacheElements();
  bindEvents();
  refs.version.textContent = `v${chrome.runtime.getManifest().version}`;
  void loadState();
});

function cacheElements() {
  refs.powerCard = document.querySelector("#powerCard");
  refs.powerToggle = document.querySelector("#powerToggle");
  refs.statusPill = document.querySelector("#statusPill");
  refs.statusPillText = document.querySelector("#statusPillText");
  refs.statusTitle = document.querySelector("#statusTitle");
  refs.statusDetail = document.querySelector("#statusDetail");
  refs.notice = document.querySelector("#notice");
  refs.noticeText = document.querySelector("#noticeText");
  refs.endpointPreview = document.querySelector("#endpointPreview");
  refs.schemePreview = document.querySelector("#schemePreview");
  refs.form = document.querySelector("#proxyForm");
  refs.scheme = document.querySelector("#scheme");
  refs.port = document.querySelector("#port");
  refs.host = document.querySelector("#host");
  refs.bypassLocal = document.querySelector("#bypassLocal");
  refs.bypassList = document.querySelector("#bypassList");
  refs.dirtyBadge = document.querySelector("#dirtyBadge");
  refs.saveButton = document.querySelector("#saveButton");
  refs.version = document.querySelector("#version");
  refs.toast = document.querySelector("#toast");
}

function bindEvents() {
  refs.form.addEventListener("submit", (event) => {
    event.preventDefault();
    void saveConfig();
  });

  refs.form.addEventListener("input", () => {
    markDirty();
  });

  refs.form.addEventListener("change", () => {
    markDirty();
  });

  refs.powerToggle.addEventListener("click", () => {
    void toggleProxy();
  });
}

async function send(type, payload = {}) {
  let timeoutId = 0;
  const timeout = new Promise((_, reject) => {
    timeoutId = window.setTimeout(() => {
      reject(new Error("后台响应超时，请重新打开插件"));
    }, 15000);
  });

  try {
    const response = await Promise.race([
      chrome.runtime.sendMessage({ type, ...payload }),
      timeout
    ]);

    if (!response || response.ok !== true) {
      throw new Error(response && response.error ? response.error : "后台服务无响应");
    }

    return response.state;
  } finally {
    window.clearTimeout(timeoutId);
  }
}

async function loadState() {
  try {
    const state = await send("GET_STATE");
    currentState = state;
    dirty = false;
    populateForm(state.config);
    render(state);
  } catch (error) {
    showToast(`读取状态失败：${error.message}`, true);
    refs.statusPill.dataset.tone = "warn";
    refs.statusPillText.textContent = "读取失败";
    refs.statusTitle.textContent = "无法读取代理状态";
    refs.statusDetail.textContent = "请关闭弹窗后重新打开，或检查扩展是否已启用。";
  }
}

function populateForm(config) {
  refs.scheme.value = config.scheme;
  refs.port.value = String(config.port);
  refs.host.value = config.host;
  refs.bypassLocal.checked = config.bypassLocal;
  refs.bypassList.value = config.bypassList;
  updateEndpointPreview();
}

function readForm() {
  return {
    scheme: refs.scheme.value,
    host: refs.host.value,
    port: refs.port.value,
    bypassLocal: refs.bypassLocal.checked,
    bypassList: refs.bypassList.value
  };
}

function markDirty() {
  dirty = true;
  updateEndpointPreview();
  updateActionState();
}

function updateEndpointPreview() {
  const host = refs.host.value.trim() || "—";
  const port = refs.port.value.trim() || "—";
  const displayHost = host.includes(":") && !host.startsWith("[") ? `[${host}]` : host;
  refs.endpointPreview.textContent = `${displayHost}:${port}`;
  refs.schemePreview.textContent = schemeLabel(refs.scheme.value);
}

function updateActionState() {
  const enabled = currentState && currentState.config.enabled;
  refs.dirtyBadge.hidden = !dirty;
  refs.saveButton.disabled = busy || !dirty;
  refs.saveButton.textContent = enabled ? "应用配置" : "保存配置";
  refs.powerToggle.disabled = busy;
}

function setBusy(nextBusy) {
  busy = nextBusy;
  document.body.classList.toggle("is-busy", busy);
  updateActionState();
}

function render(state) {
  const config = state.config;
  const actual = state.actual;
  const desired = Boolean(config.enabled);
  const effective = desired && actual.effective;
  const conflict = desired && !actual.effective;

  refs.powerCard.classList.toggle("is-on", desired);
  refs.powerToggle.setAttribute("aria-checked", String(desired));
  refs.powerToggle.setAttribute("aria-label", desired ? "关闭全局代理" : "开启全局代理");

  if (effective) {
    setStatus("on", "运行中", "全局代理已开启");
    refs.statusDetail.textContent = `浏览器请求将全部发往 ${formatEndpoint(config)}`;
  } else if (conflict && actual.controlledByOther) {
    setStatus("warn", "被占用", "代理未能生效");
    refs.statusDetail.textContent = "浏览器代理正被其他扩展控制，本插件无法覆盖。";
  } else if (conflict && actual.notControllable) {
    setStatus("warn", "受限制", "代理未能生效");
    refs.statusDetail.textContent = "浏览器代理被系统策略锁定，当前配置无法应用。";
  } else if (conflict) {
    setStatus("warn", "待生效", "代理尚未接管");
    refs.statusDetail.textContent = "设置已保存，但浏览器尚未应用代理，请重新开启。";
  } else {
    setStatus("off", "已关闭", "代理已关闭");
    refs.statusDetail.textContent = "开启后，Chrome / Edge 的全部请求都会交给本机 Clash。";
  }

  renderNotice(config, actual);
  updateActionState();
}

function setStatus(tone, pillText, title) {
  refs.statusPill.dataset.tone = tone;
  refs.statusPillText.textContent = pillText;
  refs.statusTitle.textContent = title;
}

function renderNotice(config, actual) {
  let message = "";

  if (config.enabled && actual.controlledByOther) {
    message = "检测到其他代理扩展正在接管浏览器代理。请先关闭冲突扩展，再重新开启本插件。";
  } else if (config.enabled && actual.notControllable) {
    message = "代理设置由浏览器策略管理，个人扩展无法修改。请联系设备管理员。";
  } else if (config.enabled && !actual.effective) {
    message = "配置已保存但未生效。可尝试关闭后重新开启，或检查浏览器是否允许扩展修改代理。";
  } else if (!config.enabled && actual.controlledByOther) {
    message = "本插件已关闭，但另一个代理扩展仍在控制浏览器代理。";
  } else if (!config.enabled && actual.effective) {
    message = "浏览器仍在使用本插件写入的代理设置，请重新开启后再关闭以同步状态。";
  }

  refs.notice.hidden = !message;
  refs.noticeText.textContent = message;
}

async function toggleProxy() {
  if (busy || !currentState) {
    return;
  }

  const turnOn = !currentState.config.enabled;
  setBusy(true);

  try {
    const message = { enabled: turnOn };
    if (turnOn || dirty) {
      message.config = readForm();
    }

    const state = await send("SET_ENABLED", message);
    currentState = state;
    dirty = false;
    populateForm(state.config);
    render(state);
    showToast(turnOn ? "已开启全局代理" : "已关闭，恢复浏览器默认代理");
  } catch (error) {
    showToast(`操作失败：${error.message}`, true);
    await refreshAfterError();
  } finally {
    setBusy(false);
  }
}

async function saveConfig() {
  if (busy || !currentState) {
    return;
  }

  let validated;
  try {
    validated = validateConfig(readForm());
  } catch (error) {
    showToast(error.message, true);
    return;
  }

  setBusy(true);

  try {
    const state = await send("UPDATE_CONFIG", { config: validated });
    currentState = state;
    dirty = false;
    populateForm(state.config);
    render(state);
    showToast(state.config.enabled ? "配置已应用" : "配置已保存");
  } catch (error) {
    showToast(`保存失败：${error.message}`, true);
    await refreshAfterError();
  } finally {
    setBusy(false);
  }
}

async function refreshAfterError() {
  try {
    const state = await send("GET_STATE");
    currentState = state;
    render(state);
  } catch {
    updateActionState();
  }
}

function showToast(message, isError = false) {
  window.clearTimeout(toastTimer);
  refs.toast.textContent = message;
  refs.toast.classList.toggle("is-error", isError);
  refs.toast.classList.add("is-visible");

  toastTimer = window.setTimeout(() => {
    refs.toast.classList.remove("is-visible");
  }, 2800);
}
