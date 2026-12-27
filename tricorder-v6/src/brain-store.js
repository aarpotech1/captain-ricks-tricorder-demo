// The brain's store: every piece of data the Engine Build keeps rides in
// Ricky's hands, in the brain's own memory. The build keeps no storage of
// its own on the device — the machine already has more than enough room for
// everything it holds — so nothing here writes to the browser's storage.
// The brain names the record it keeps and nothing more (RICKY.laws:
// Integrity, Honest Counts & Receipts).
import { RICKY } from './brain.js';

export const brainStore = {
  keeper: RICKY.name,
  memory: new Map(),

  get(key, fallback = null) {
    return this.memory.has(key) ? this.memory.get(key) : fallback;
  },

  set(key, value) {
    this.memory.set(key, value);
    return true;
  },

  remove(key) {
    this.memory.delete(key);
  },

  keys() {
    return Array.from(this.memory.keys());
  }
};
