export interface KeyValueStorageAdapter {
  readonly isPersistent: boolean;
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
  removeItem: (key: string) => void;
}

/**
 * Safely wraps window.localStorage with SSR and browser privacy-mode guards.
 */
export function createBrowserLocalStorageAdapter(): KeyValueStorageAdapter | null {
  if (typeof window === "undefined") {
    return null;
  }

  try {
    const storage = window.localStorage;
    const probeKey = "__aerobalance_probe__";
    storage.setItem(probeKey, "1");
    storage.removeItem(probeKey);

    return {
      isPersistent: true,
      getItem: (key) => storage.getItem(key),
      setItem: (key, value) => storage.setItem(key, value),
      removeItem: (key) => storage.removeItem(key),
    };
  } catch {
    return null;
  }
}

/**
 * Deterministic in-memory fallback adapter used on SSR or restricted browsers and unit tests.
 */
export function createMemoryStorageAdapter(
  initialEntries?: Record<string, string>
): KeyValueStorageAdapter {
  const store = new Map<string, string>(
    initialEntries ? Object.entries(initialEntries) : []
  );

  return {
    isPersistent: false,
    getItem: (key) => store.get(key) ?? null,
    setItem: (key, value) => {
      store.set(key, value);
    },
    removeItem: (key) => {
      store.delete(key);
    },
  };
}
