"use client";

import { useCallback, useSyncExternalStore } from "react";

const PREF_EVENT = "wert-pref";
const noopSubscribe = () => () => {};

/** True after hydration on the client; false during server render. */
export function useIsClient() {
  return useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false
  );
}

function subscribePrefs(cb: () => void) {
  window.addEventListener(PREF_EVENT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(PREF_EVENT, cb);
    window.removeEventListener("storage", cb);
  };
}

export function notifyPrefsChanged() {
  window.dispatchEvent(new Event(PREF_EVENT));
}

/** A small string preference kept in local/session storage, safe for SSR. */
export function usePreference<T extends string>(
  key: string,
  fallback: T,
  storage: "local" | "session" = "local"
): [T, (value: T) => void] {
  const read = () => {
    try {
      const store = storage === "local" ? window.localStorage : window.sessionStorage;
      return (store.getItem(key) as T | null) ?? fallback;
    } catch {
      return fallback;
    }
  };
  const value = useSyncExternalStore(subscribePrefs, read, () => fallback);
  const set = useCallback(
    (next: T) => {
      try {
        const store = storage === "local" ? window.localStorage : window.sessionStorage;
        store.setItem(key, next);
      } catch {
        /* storage unavailable */
      }
      notifyPrefsChanged();
    },
    [key, storage]
  );
  return [value, set];
}

/** Current theme as applied on <html>. */
export function useThemeValue(): "light" | "dark" {
  return useSyncExternalStore(
    subscribePrefs,
    () => (document.documentElement.classList.contains("dark") ? "dark" : "light"),
    () => "light"
  );
}
