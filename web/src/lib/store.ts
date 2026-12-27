import { writable } from "svelte/store";
import {
  defaultData,
  sanitizeStoredCardData,
  type BusinessCardData,
} from "./types";

const storageKey = "cardSmithData";

function createStore() {
  const { subscribe, set, update } =
    writable<BusinessCardData>(loadFromStorage());

  function loadFromStorage(): BusinessCardData {
    if (typeof window === "undefined") return { ...defaultData };
    try {
      const saved = sessionStorage.getItem(storageKey);
      if (saved) return sanitizeStoredCardData(JSON.parse(saved));
    } catch {}
    return { ...defaultData };
  }

  function saveToStorage(data: BusinessCardData) {
    if (typeof window === "undefined") return;
    try {
      sessionStorage.setItem(storageKey, JSON.stringify(data));
    } catch {
      // Storage may be blocked or full. Keep the in-memory card editable.
    }
  }

  return {
    subscribe,
    set: (data: BusinessCardData) => {
      saveToStorage(data);
      set(data);
    },
    update: (fn: (data: BusinessCardData) => BusinessCardData) => {
      update((data) => {
        const next = fn(data);
        saveToStorage(next);
        return next;
      });
    },
    reset: () => {
      if (typeof window !== "undefined") {
        try {
          sessionStorage.removeItem(storageKey);
        } catch {
          // Clear the in-memory card even if saved data could not be removed.
        }
      }
      set({ ...defaultData });
    },
  };
}

export const cardStore = createStore();
