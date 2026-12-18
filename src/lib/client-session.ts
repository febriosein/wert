"use client";

/**
 * Ends the session and hard-navigates away so in-memory caches (file list, QR)
 * are dropped and the browser Back button cannot reopen the file page.
 */
export async function logoutAndLeave() {
  try {
    sessionStorage.removeItem("wert-active-user");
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
