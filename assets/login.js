import { formatAuthError, onAuthStateChange, signInWithEmail, signUpWithEmail } from "./auth.js";
import { $ } from "./ui.js";

const authForm = $("authForm");
const authEmail = $("authEmail");
const authPassword = $("authPassword");
const loginBtn = $("loginBtn");
const signupBtn = $("signupBtn");
const authAlert = $("authAlert");
const togglePassword = $("togglePassword");
const rememberMe = $("rememberMe");

function setAuthLoading(loading) {
  loginBtn.disabled = loading;
  signupBtn.disabled = loading;
  authEmail.disabled = loading;
  authPassword.disabled = loading;
  togglePassword.disabled = loading;
}

function showAlert(message, { ok = false } = {}) {
  if (!message) {
    authAlert.hidden = true;
    authAlert.textContent = "";
    authAlert.classList.remove("ok");
    return;
  }
  authAlert.hidden = false;
  authAlert.textContent = message;
  authAlert.classList.toggle("ok", ok);
}

function saveRememberedEmail() {
  try {
    if (rememberMe?.checked) localStorage.setItem("fg_email", authEmail.value || "");
    else localStorage.removeItem("fg_email");
  } catch {
    // ignore
  }
}

function loadRememberedEmail() {
  try {
    const saved = localStorage.getItem("fg_email");
    if (saved) {
      authEmail.value = saved;
      if (rememberMe) rememberMe.checked = true;
    }
  } catch {
    // ignore
  }
}

authForm?.addEventListener("submit", async (e) => {
  e.preventDefault();
  showAlert("");
  setAuthLoading(true);
  try {
    await signInWithEmail(authEmail.value, authPassword.value);
    saveRememberedEmail();
  } catch (err) {
    showAlert(formatAuthError(err));
  } finally {
    setAuthLoading(false);
  }
});

signupBtn.addEventListener("click", async () => {
  showAlert("");
  setAuthLoading(true);
  try {
    const res = await signUpWithEmail(authEmail.value, authPassword.value);
    if (res?.user && !res?.session) {
      showAlert("Signup successful. Check your email to confirm your account, then log in.", { ok: true });
    }
    saveRememberedEmail();
  } catch (err) {
    showAlert(formatAuthError(err));
  } finally {
    setAuthLoading(false);
  }
});

togglePassword?.addEventListener("click", () => {
  const isHidden = authPassword.type === "password";
  authPassword.type = isHidden ? "text" : "password";
  togglePassword.textContent = isHidden ? "Hide" : "Show";
  togglePassword.setAttribute("aria-label", isHidden ? "Hide password" : "Show password");
});

loadRememberedEmail();

onAuthStateChange((session) => {
  if (session?.user) {
    window.location.href = "./app.html#/dashboard";
  }
});

