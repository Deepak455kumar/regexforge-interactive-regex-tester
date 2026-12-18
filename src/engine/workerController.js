import {
  MAX_DISPLAYED_MATCHES,
  MAX_PATTERN_LENGTH,
  MAX_TEXT_LENGTH,
  WORKER_TIMEOUT_MS,
} from './constants.js';

function createDefaultWorker() {
  return new Worker(new URL('./regex.worker.js', import.meta.url), {
    type: 'module',
  });
}

/**
 * Manages isolated Web Worker execution for user-supplied regular expressions.
 * Guarantees:
 * - Pre-checks input & pattern size limits before posting large payloads.
 * - Hard terminates timed-out workers via worker.terminate() and recreates a fresh worker.
 * - Prevents stale results when newer requests supersede in-flight ones.
 */
export class RegexWorkerController {
  constructor({
    timeoutMs = WORKER_TIMEOUT_MS,
    limits = {},
    workerFactory = createDefaultWorker,
  } = {}) {
    this.timeoutMs = timeoutMs;
    this.limits = {
      maxPatternLength: limits.maxPatternLength ?? MAX_PATTERN_LENGTH,
      maxTextLength: limits.maxTextLength ?? MAX_TEXT_LENGTH,
      maxMatches: limits.maxMatches ?? MAX_DISPLAYED_MATCHES,
    };
    this.workerFactory = workerFactory;
    this.worker = null;
    this.requestSeq = 0;
    this.latestRequestId = 0;
    this.pendingJob = null;
    this.workerCreationCount = 0;
    this.workerTerminationCount = 0;
    this.disposed = false;
  }

  ensureWorker() {
    if (this.disposed) {
      return null;
    }
    if (!this.worker) {
      const worker = this.workerFactory();
      this.workerCreationCount += 1;
      worker.onmessage = (event) => this.handleWorkerMessage(event);
      worker.onerror = (error) => this.handleWorkerError(error);
      this.worker = worker;
    }
    return this.worker;
  }

  terminateCurrentWorker() {
    if (this.worker) {
      this.worker.onmessage = null;
      this.worker.onerror = null;
      this.worker.terminate();
      this.worker = null;
      this.workerTerminationCount += 1;
    }
  }

  cancelPendingAsStale() {
    if (this.pendingJob) {
      clearTimeout(this.pendingJob.timerId);
      const staleJob = this.pendingJob;
      this.pendingJob = null;
      // Terminate busy worker so a potentially hung regex does not keep burning CPU or block next run
      this.terminateCurrentWorker();
      staleJob.resolve({
        status: 'cancelled',
        stale: true,
        requestId: staleJob.requestId,
      });
    }
  }

  invalidatePending() {
    this.latestRequestId = ++this.requestSeq;
    this.cancelPendingAsStale();
  }

  handleWorkerMessage(event) {
    const { requestId, result } = event.data || {};
    if (!this.pendingJob || requestId !== this.latestRequestId || requestId !== this.pendingJob.requestId) {
      return;
    }
    const job = this.pendingJob;
    this.pendingJob = null;
    clearTimeout(job.timerId);
    job.resolve({
      ...result,
      stale: false,
      requestId,
    });
  }

  handleWorkerError(error) {
    if (!this.pendingJob) {
      return;
    }
    const job = this.pendingJob;
    this.pendingJob = null;
    clearTimeout(job.timerId);
    this.terminateCurrentWorker();
    this.ensureWorker();
    job.resolve({
      status: 'worker_error',
      stale: false,
      isIncomplete: true,
      requestId: job.requestId,
      errorMessage: error?.message || 'An unexpected error occurred inside the regex Web Worker.',
      matches: [],
      totalMatchesFound: 0,
      isTruncated: false,
      captureGroupCount: 0,
      capturedValueCount: 0,
      groupDefinitions: [],
      executionTimeMs: 0,
      matchCoveragePercent: job.textLength === 0 ? null : 0,
      matchedCharCount: 0,
      textLength: job.textLength,
    });
  }

  run({ pattern = '', flags = '', text = '' } = {}) {
    if (this.disposed) {
      return Promise.resolve({
        status: 'cancelled',
        stale: true,
        requestId: this.latestRequestId,
      });
    }

    const requestId = ++this.requestSeq;
    this.latestRequestId = requestId;

    // If a previous execution is still in-flight, cancel it and terminate the busy worker
    if (this.pendingJob) {
      this.cancelPendingAsStale();
    }

    const safePattern = typeof pattern === 'string' ? pattern : String(pattern ?? '');
    const safeText = typeof text === 'string' ? text : String(text ?? '');
    const safeFlags = typeof flags === 'string' ? flags : String(flags ?? '');
    const textLength = safeText.length;

    // Fast pre-flight limit checks on main thread so oversized payloads aren't cloned to worker
    if (safePattern.length > this.limits.maxPatternLength) {
      return Promise.resolve({
        status: 'limit_exceeded',
        limitType: 'pattern',
        stale: false,
        isIncomplete: true,
        requestId,
        errorMessage: `Pattern length (${safePattern.length} characters) exceeds the maximum limit of ${this.limits.maxPatternLength} characters.`,
        matches: [],
        totalMatchesFound: 0,
        isTruncated: false,
        captureGroupCount: 0,
        capturedValueCount: 0,
        groupDefinitions: [],
        executionTimeMs: 0,
        matchCoveragePercent: textLength === 0 ? null : 0,
        matchedCharCount: 0,
        textLength,
      });
    }

    if (textLength > this.limits.maxTextLength) {
      return Promise.resolve({
        status: 'limit_exceeded',
        limitType: 'text',
        stale: false,
        isIncomplete: true,
        requestId,
        errorMessage: `Test text length (${textLength.toLocaleString()} characters) exceeds the maximum limit of ${this.limits.maxTextLength.toLocaleString()} characters.`,
        matches: [],
        totalMatchesFound: 0,
        isTruncated: false,
        captureGroupCount: 0,
        capturedValueCount: 0,
        groupDefinitions: [],
        executionTimeMs: 0,
        matchCoveragePercent: textLength === 0 ? null : 0,
        matchedCharCount: 0,
        textLength,
      });
    }

    const worker = this.ensureWorker();

    return new Promise((resolve) => {
      const timerId = setTimeout(() => {
        if (!this.pendingJob || this.pendingJob.requestId !== requestId) {
          return;
        }
        this.pendingJob = null;
        // Hard-terminate hung worker and recreate a fresh standby worker
        this.terminateCurrentWorker();
        this.ensureWorker();

        resolve({
          status: 'timeout',
          stale: false,
          isIncomplete: true,
          requestId,
          timeoutMs: this.timeoutMs,
          errorMessage: `Regex execution exceeded the ${this.timeoutMs}ms safety timeout and the worker was terminated. Simplify nested or overlapping quantifiers to avoid catastrophic backtracking.`,
          matches: [],
          totalMatchesFound: 0,
          isTruncated: false,
          captureGroupCount: 0,
          capturedValueCount: 0,
          groupDefinitions: [],
          executionTimeMs: this.timeoutMs,
          matchCoveragePercent: textLength === 0 ? null : 0,
          matchedCharCount: 0,
          textLength,
        });
      }, this.timeoutMs);

      this.pendingJob = {
        requestId,
        timerId,
        textLength,
        resolve,
      };

      worker.postMessage({
        requestId,
        pattern: safePattern,
        flags: safeFlags,
        text: safeText,
        limits: this.limits,
      });
    });
  }

  dispose() {
    this.disposed = true;
    if (this.pendingJob) {
      clearTimeout(this.pendingJob.timerId);
      this.pendingJob = null;
    }
    this.terminateCurrentWorker();
  }
}
