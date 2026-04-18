export const $ = (id) => document.getElementById(id);

export function setAlert(el, message, { ok = false } = {}) {
  if (!el) return;
  if (!message) {
    el.hidden = true;
    el.textContent = "";
    el.classList.remove("ok");
    return;
  }
  el.hidden = false;
  el.textContent = message;
  if (ok) el.classList.add("ok");
  else el.classList.remove("ok");
}

export function clamp(n, min, max) {
  return Math.min(max, Math.max(min, n));
}

export function formatCompactNumber(value) {
  const n = Number(value);
  const safe = Number.isFinite(n) ? n : 0;
  return new Intl.NumberFormat(undefined, { notation: "compact", maximumFractionDigits: 2 }).format(safe);
}

export function monthKeyFromISO(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  return `${y}-${m}`;
}

export function monthLabelFromKey(key) {
  const [y, m] = String(key || "").split("-");
  const dt = new Date(Number(y), Number(m) - 1, 1);
  if (Number.isNaN(dt.getTime())) return String(key || "");
  return new Intl.DateTimeFormat(undefined, { month: "short", year: "2-digit" }).format(dt);
}

export function toNumber(value) {
  const n = Number(value);
  return Number.isFinite(n) ? n : NaN;
}

export function html(strings, ...values) {
  let out = "";
  for (let i = 0; i < strings.length; i++) {
    out += strings[i];
    if (i < values.length) out += String(values[i]);
  }
  return out;
}

export function safeText(s) {
  const div = document.createElement("div");
  div.textContent = String(s ?? "");
  return div.innerHTML;
}

export function throttle(fn, ms) {
  let last = 0;
  let timeout = null;
  return (...args) => {
    const now = Date.now();
    const remaining = ms - (now - last);
    if (remaining <= 0) {
      last = now;
      fn(...args);
      return;
    }
    if (timeout) return;
    timeout = setTimeout(() => {
      timeout = null;
      last = Date.now();
      fn(...args);
    }, remaining);
  };
}

