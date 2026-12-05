/**
 * 零后端数据埋点封装（兼容国内网络：百度统计 + Microsoft Clarity）
 * 未配置第三方统计脚本时静默跳过，绝不抛出异常。
 */

function isLocalHost() {
  try {
    if (typeof window === "undefined" || !window.location) return true;
    const h = window.location.hostname;
    return !h || h === "localhost" || h === "127.0.0.1" || h === "[::1]" || h.endsWith(".local");
  } catch {
    return true;
  }
}

export function trackEvent(eventName, params = {}) {
  try {
    if (isLocalHost()) return;

    // 1. 百度统计（Baidu Tongji）
    if (typeof window !== "undefined" && Array.isArray(window._hmt)) {
      const label = Object.keys(params).length > 0 ? JSON.stringify(params) : "";
      const numVal = typeof params.score === "number" ? params.score : undefined;
      if (numVal !== undefined) {
        window._hmt.push(["_trackEvent", "club_exam", eventName, label, numVal]);
      } else {
        window._hmt.push(["_trackEvent", "club_exam", eventName, label]);
      }
    }

    // 2. Microsoft Clarity 自定义事件与标签
    if (typeof window !== "undefined" && typeof window.clarity === "function") {
      window.clarity("event", eventName);
      for (const [key, val] of Object.entries(params)) {
        if (val !== undefined && val !== null) {
          window.clarity("set", `${eventName}_${key}`, String(val));
        }
      }
    }
  } catch {
    // 静默容错，不影响主业务流程
  }
}
