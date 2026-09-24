export class MemoryStorage {
  values = new Map();

  getItem(key) {
    return this.values.get(key) ?? null;
  }

  setItem(key, value) {
    this.values.set(key, value);
  }

  removeItem(key) {
    this.values.delete(key);
  }
}

export function installPracticeWindow(storage) {
  const events = [];
  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: {
      localStorage: storage,
      sessionStorage: storage,
      dispatchEvent(event) {
        events.push(event.type);
        return true;
      },
    },
  });
  return events;
}

export function removePracticeWindow() {
  Reflect.deleteProperty(globalThis, "window");
}
