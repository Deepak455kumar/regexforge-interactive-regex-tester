import { executeRegexSearch } from './regexEngine.js';

self.onmessage = (event) => {
  const { requestId, pattern, flags, text, limits } = event.data || {};
  const result = executeRegexSearch({ pattern, flags, text, limits });
  self.postMessage({ requestId, result });
};
