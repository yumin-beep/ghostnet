// Test environment setup (manual fix, not Kiro).
// Node 25 defines a global `localStorage` object whose methods are missing
// unless Node is started with --localstorage-file. Replace it with a small
// in-memory Storage so code that persists to localStorage can be tested.
import fc from 'fast-check';

class MemoryStorage implements Storage {
  private data = new Map<string, string>();
  get length(): number { return this.data.size; }
  clear(): void { this.data.clear(); }
  getItem(key: string): string | null { return this.data.has(key) ? this.data.get(key)! : null; }
  key(index: number): string | null { return Array.from(this.data.keys())[index] ?? null; }
  removeItem(key: string): void { this.data.delete(key); }
  setItem(key: string, value: string): void { this.data.set(key, String(value)); }
}

Object.defineProperty(globalThis, 'localStorage', {
  value: new MemoryStorage(),
  configurable: true,
  writable: true,
});

// Configure fast-check with a fixed seed for deterministic property-based testing.
// If a test fails, investigate the failing seed rather than changing it—it indicates
// a real bug that needs fixing, not randomness to work around.
fc.configureGlobal({ seed: 42 });
