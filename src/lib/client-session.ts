"use client";

/** Page name this tab is signed in to; shared pages such as /alat show it in the navbar. */
const ACTIVE_USER_KEY = "wert-active-user";

/**
 * Records the page this tab is signed in to. Only pass a name the server confirmed for the
 * current session, never one taken from the URL alone.
 */
export function rememberActiveUser(username: string) {
  try {
    sessionStorage.setItem(ACTIVE_USER_KEY, username);
  } catch {
    /* storage unavailable */
  }
}

/**
 * Opens a page name through the homepage, which checks the name and asks for its PIN if it has one.
 * Used when this browser has no session, or is signed in to a different page than the URL names.
 */
export function reopenViaHome(username: string) {
  window.location.replace(`/?buka=${encodeURIComponent(username)}`);
}

/**
 * Ends the session and hard-navigates away so in-memory caches (file list, QR)
 * are dropped and the browser Back button cannot reopen the file page.
 */
export async function logoutAndLeave() {
  try {
    sessionStorage.removeItem(ACTIVE_USER_KEY);
  } catch {
    /* ignore */
  }
  try {
    await fetch("/api/auth/logout", { method: "POST" });
  } catch {
    // Network failure: still leave the page; the session cookie expires on its own.
  }
  window.location.replace("/?keluar=1");
}

export type ThemeChoice = "light" | "dark";

export function getTheme(): ThemeChoice {
  if (typeof document === "undefined") return "light";
  return document.documentElement.classList.contains("dark") ? "dark" : "light";
}

export function setTheme(theme: ThemeChoice) {
  document.documentElement.classList.toggle("dark", theme === "dark");
  try {
    localStorage.setItem("wert-theme", theme);
  } catch {
    // Storage unavailable (private mode); theme still applies for this page.
  }
  window.dispatchEvent(new Event("wert-pref"));
}
