import { get } from "svelte/store";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { defaultData } from "./types";

const storageKey = "cardSmithData";
const sample = { ...defaultData, name: "Sample Person" };

describe("cardStore", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.stubGlobal("window", {});
    const values = new Map<string, string>();
    vi.stubGlobal("sessionStorage", {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => void values.set(key, value),
      removeItem: (key: string) => void values.delete(key),
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("sets and updates the card when saving fails", async () => {
    const { cardStore } = await import("./store");
    sessionStorage.setItem = () => {
      throw new DOMException("blocked", "QuotaExceededError");
    };

    cardStore.set(sample);
    expect(get(cardStore)).toEqual(sample);
    cardStore.update((data) => ({ ...data, title: "Sample role" }));
    expect(get(cardStore)).toEqual({ ...sample, title: "Sample role" });
  });

  it("resets the in-memory card when removing storage fails", async () => {
    sessionStorage.setItem(storageKey, JSON.stringify(sample));
    const { cardStore } = await import("./store");
    sessionStorage.removeItem = () => {
      throw new DOMException("blocked", "SecurityError");
    };

    expect(get(cardStore)).toEqual(sample);
    cardStore.reset();
    expect(get(cardStore)).toEqual(defaultData);
  });

  it("still saves, restores, and clears the card when storage works", async () => {
    const { cardStore } = await import("./store");
    cardStore.update(() => sample);
    expect(sessionStorage.getItem(storageKey)).toBe(JSON.stringify(sample));

    vi.resetModules();
    const { cardStore: restoredStore } = await import("./store");
    expect(get(restoredStore)).toEqual(sample);
    restoredStore.reset();
    expect(sessionStorage.getItem(storageKey)).toBeNull();
    expect(get(restoredStore)).toEqual(defaultData);
  });
});
