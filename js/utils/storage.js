/**
 * 安全本地存储封装（兼容隐私模式 / 禁用 Cookie / 受限微信 WebView）
 * 任何存储异常自动降级到内存缓存，绝不抛出未捕获错误。
 */

const memoryFallback = new Map();

export function safeStorageGet(key, fallback = null) {
  try {
    if (typeof window !== "undefined" && window.localStorage) {
      const val = window.localStorage.getItem(key);
      return val !== null ? val : fallback;
    }
  } catch {
    // 忽略受限存储环境异常
  }
  return memoryFallback.has(key) ? memoryFallback.get(key) : fallback;
}

export function safeStorageSet(key, value) {
  const strVal = String(value);
  memoryFallback.set(key, strVal);
  try {
    if (typeof window !== "undefined" && window.localStorage) {
      window.localStorage.setItem(key, strVal);
      return true;
    }
  } catch {
    // 忽略隐私模式或配额超限异常
  }
  return false;
}

export function safeStorageGetJson(key, fallback = {}) {
  const raw = safeStorageGet(key, null);
  if (raw === null) return fallback;
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : fallback;
  } catch {
    return fallback;
  }
}

export function safeStorageSetJson(key, obj) {
  try {
    return safeStorageSet(key, JSON.stringify(obj));
  } catch {
    return false;
  }
}
