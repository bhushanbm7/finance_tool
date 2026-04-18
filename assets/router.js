const DEFAULT_ROUTE = "dashboard";

function normalizeRoute(raw) {
  const cleaned = String(raw || "").replace(/^#\/?/, "").trim();
  if (!cleaned) return DEFAULT_ROUTE;
  return cleaned;
}

export function getRouteFromLocation() {
  return normalizeRoute(window.location.hash);
}

export function setActiveNav(route) {
  const items = Array.from(document.querySelectorAll(".nav-item[data-route]"));
  for (const a of items) {
    a.classList.toggle("is-active", a.dataset.route === route);
  }
}

export function showPage(route) {
  const pages = Array.from(document.querySelectorAll("[data-page]"));
  for (const el of pages) {
    el.hidden = el.dataset.page !== route;
  }
  setActiveNav(route);
}

export function ensureValidRouteOrRedirect() {
  const route = getRouteFromLocation();
  const exists = document.querySelector(`[data-page="${CSS.escape(route)}"]`);
  if (!exists) {
    window.location.hash = `#/${DEFAULT_ROUTE}`;
    return DEFAULT_ROUTE;
  }
  return route;
}

export function initRouter({ onRouteChange }) {
  const handler = () => {
    const route = ensureValidRouteOrRedirect();
    showPage(route);
    onRouteChange?.(route);
  };

  window.addEventListener("hashchange", handler);
  handler();

  return () => window.removeEventListener("hashchange", handler);
}

