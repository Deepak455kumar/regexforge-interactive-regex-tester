import '@testing-library/jest-dom';
import { executeRegexSearch } from '../engine/regexEngine.js';

// Provide a lightweight Web Worker shim for jsdom component tests
if (typeof globalThis.Worker === 'undefined') {
  globalThis.Worker = class JsdomRegexWorker {
    constructor() {
      this.onmessage = null;
      this.onerror = null;
      this._terminated = false;
    }

    postMessage(data) {
      const { requestId, pattern, flags, text, limits } = data || {};
      setTimeout(() => {
        if (this._terminated || !this.onmessage) return;
        const result = executeRegexSearch({ pattern, flags, text, limits });
        this.onmessage({ data: { requestId, result } });
      }, 0);
    }

    terminate() {
      this._terminated = true;
    }
  };
}
