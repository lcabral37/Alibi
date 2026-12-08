// Builds a daily case off the main thread, so the page stays responsive while
// a big board is generated.
import { build } from './builder.js';

self.onmessage = (e) => {
  const { spec, seed } = e.data;
  try {
    self.postMessage({ puz: build(spec, 0, seed) });
  } catch (err) {
    self.postMessage({ error: String(err) });
  }
};
