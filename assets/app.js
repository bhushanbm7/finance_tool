import {
  getSession,
  onAuthStateChange,
  signOut,
} from "./auth.js";
import { addTransaction, deleteTransaction, listTransactions } from "./transactions.js";
import { $ } from "./ui.js";
import { initRouter } from "./router.js";
import { createDashboardPage } from "./pages/dashboard.js";
import { createExpensesPage } from "./pages/expenses.js";
import { createSipPage } from "./pages/sip.js";
import { createEmiPage } from "./pages/emi.js";
import { createAboutSipPage } from "./pages/aboutSip.js";

let currentSession = null;
let currentTransactions = [];

function createEmitter() {
  const map = new Map();
  return {
    on(event, handler) {
      const set = map.get(event) || new Set();
      set.add(handler);
      map.set(event, set);
      return () => set.delete(handler);
    },
    emit(event, payload) {
      const set = map.get(event);
      if (!set) return;
      for (const fn of set) fn(payload);
    },
  };
}

const emitter = createEmitter();

const appSection = $("appSection");
const sidebar = $("sidebar");
const navToggle = $("navToggle");
const userPill = $("userPill");
const userEmail = $("userEmail");
const logoutBtn = $("logoutBtn");

async function refreshTransactions() {
  if (!currentSession?.user?.id) return;
  try {
    currentTransactions = await listTransactions(currentSession.user.id);
    emitter.emit("transactions:changed", currentTransactions);
  } catch {
    // pages will show their own alerts; keep bootstrap quiet
  }
}

function setAuthedUI(session) {
  const isAuthed = Boolean(session?.user);
  appSection.hidden = !isAuthed;
  userPill.hidden = !isAuthed;
  sidebar.hidden = !isAuthed;
  userEmail.textContent = isAuthed ? session.user.email || "(unknown)" : "";
  emitter.emit("session:changed", session);
}

logoutBtn.addEventListener("click", async () => {
  logoutBtn.disabled = true;
  try {
    await signOut();
  } finally {
    logoutBtn.disabled = false;
  }
});

navToggle?.addEventListener("click", () => {
  sidebar?.classList.toggle("is-open");
});

document.addEventListener("click", (e) => {
  const a = e.target?.closest?.("a.nav-item");
  if (!a) return;
  sidebar?.classList.remove("is-open");
});

async function addTx(payload) {
  const inserted = await addTransaction(payload);
  currentTransactions = [inserted, ...currentTransactions];
  emitter.emit("transactions:changed", currentTransactions);
  return inserted;
}

async function deleteTx(id) {
  await deleteTransaction(id);
  currentTransactions = currentTransactions.filter((t) => t.id !== id);
  emitter.emit("transactions:changed", currentTransactions);
}

(async function init() {
  const app = {
    getSession: () => currentSession,
    getTransactions: () => currentTransactions,
    refreshTransactions,
    addTransaction: addTx,
    deleteTransaction: deleteTx,
    on: emitter.on,
  };

  const pages = new Map([
    ["dashboard", createDashboardPage(document.getElementById("page-dashboard"), app)],
    ["expenses", createExpensesPage(document.getElementById("page-expenses"), app)],
    ["sip", createSipPage(document.getElementById("page-sip"), app)],
    ["emi", createEmiPage(document.getElementById("page-emi"), app)],
    ["about-sip", createAboutSipPage(document.getElementById("page-about-sip"), app)],
  ]);

  initRouter({
    onRouteChange: (route) => {
      pages.get(route)?.render?.();
    },
  });

  try {
    currentSession = await getSession();
    if (!currentSession?.user) {
      window.location.href = "./login.html";
      return;
    }
    setAuthedUI(currentSession);
    if (!window.location.hash || window.location.hash === "#") window.location.hash = "#/dashboard";
    await refreshTransactions();
  } catch (err) {
    // fall back to login on unexpected auth errors
    window.location.href = "./login.html";
    return;
  }

  onAuthStateChange(async (session) => {
    currentSession = session;
    if (!session?.user) {
      window.location.href = "./login.html";
      return;
    }
    setAuthedUI(session);
    await refreshTransactions();
  });
})();

