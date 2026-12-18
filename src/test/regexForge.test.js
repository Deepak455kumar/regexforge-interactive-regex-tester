import { describe, expect, it, vi } from 'vitest';
import {
  buildHighlightSegments,
  executeRegexSearch,
  formatMatchesForClipboard,
  toggleRegexFlag,
} from '../engine/regexEngine.js';
import {
  MAX_DISPLAYED_MATCHES,
  MAX_PATTERN_LENGTH,
  MAX_TEXT_LENGTH,
} from '../engine/constants.js';
import { RegexWorkerController } from '../engine/workerController.js';
import { PATTERN_LIBRARY, INTERACTIVE_EXAMPLES } from '../data/patternLibrary.js';
import { explainRegexPattern } from '../engine/patternExplainer.js';

describe('RegexForge Core Matching Engine', () => {
  it('performs basic non-global matching (first match only when g is disabled)', () => {
    const res = executeRegexSearch({
      pattern: '\\d+',
      flags: '',
      text: 'Item 42 and Item 108',
    });

    expect(res.status).toBe('success');
    expect(res.totalMatchesFound).toBe(1);
    expect(res.matches[0].value).toBe('42');
    expect(res.matches[0].startIndex).toBe(5);
    expect(res.matches[0].endIndex).toBe(7);
    expect(res.matches[0].length).toBe(2);
  });

  it('performs global matching and computes exact UTF-16 start and end indices', () => {
    const res = executeRegexSearch({
      pattern: '\\bINV-\\d{4}\\b',
      flags: 'g',
      text: 'Order INV-1024 and INV-2048',
    });

    expect(res.status).toBe('success');
    expect(res.totalMatchesFound).toBe(2);
    expect(res.matches[0]).toMatchObject({
      matchNumber: 1,
      value: 'INV-1024',
      startIndex: 6,
      endIndex: 14,
      length: 8,
    });
    expect(res.matches[1]).toMatchObject({
      matchNumber: 2,
      value: 'INV-2048',
      startIndex: 19,
      endIndex: 27,
      length: 8,
    });
  });

  it('supports case-insensitive (i) flag matching', () => {
    const sensitive = executeRegexSearch({
      pattern: 'regexforge',
      flags: 'g',
      text: 'RegexForge and REGEXFORGE',
    });
    expect(sensitive.status).toBe('no_matches');
    expect(sensitive.totalMatchesFound).toBe(0);

    const insensitive = executeRegexSearch({
      pattern: 'regexforge',
      flags: 'gi',
      text: 'RegexForge and REGEXFORGE',
    });
    expect(insensitive.status).toBe('success');
    expect(insensitive.totalMatchesFound).toBe(2);
  });

  it('distinguishes multiline (m) anchor behavior from dotAll (s) newline matching', () => {
    const sample = 'alpha\nbeta';

    // Without m, ^beta$ does not match second line
    const withoutM = executeRegexSearch({
      pattern: '^beta$',
      flags: 'g',
      text: sample,
    });
    expect(withoutM.totalMatchesFound).toBe(0);

    // With m, ^beta$ matches second line, while . still does NOT cross \n
    const withM = executeRegexSearch({
      pattern: '^beta$',
      flags: 'gm',
      text: sample,
    });
    expect(withM.totalMatchesFound).toBe(1);
    expect(withM.matches[0].value).toBe('beta');

    const dotWithMOnly = executeRegexSearch({
      pattern: 'alpha.beta',
      flags: 'gm',
      text: sample,
    });
    expect(dotWithMOnly.totalMatchesFound).toBe(0);

    // With s (dotAll), . matches \n
    const dotWithS = executeRegexSearch({
      pattern: 'alpha.beta',
      flags: 'gs',
      text: sample,
    });
    expect(dotWithS.totalMatchesFound).toBe(1);
    expect(dotWithS.matches[0].value).toBe('alpha\nbeta');
  });

  it('supports Unicode (u) matching with astral code points', () => {
    const res = executeRegexSearch({
      pattern: '\\u{1F680}+',
      flags: 'gu',
      text: 'Launch 🚀🚀 complete',
    });

    expect(res.status).toBe('success');
    expect(res.totalMatchesFound).toBe(1);
    expect(res.matches[0].value).toBe('🚀🚀');
    // Each 🚀 is 2 UTF-16 code units
    expect(res.matches[0].startIndex).toBe(7);
    expect(res.matches[0].length).toBe(4);
    expect(res.matches[0].endIndex).toBe(11);
  });

  it('detects invalid regex patterns and unsupported/duplicate flags cleanly', () => {
    const unclosedClass = executeRegexSearch({
      pattern: '[A-Z',
      flags: 'g',
      text: 'ABC',
    });
    expect(unclosedClass.status).toBe('invalid_regex');
    expect(unclosedClass.errorMessage).toBeTruthy();

    const invalidQuantifier = executeRegexSearch({
      pattern: '*abc',
      flags: 'g',
      text: 'abc',
    });
    expect(invalidQuantifier.status).toBe('invalid_regex');

    const unbalancedParen = executeRegexSearch({
      pattern: '(abc',
      flags: 'g',
      text: 'abc',
    });
    expect(unbalancedParen.status).toBe('invalid_regex');

    const duplicateFlags = executeRegexSearch({
      pattern: 'abc',
      flags: 'gg',
      text: 'abc',
    });
    expect(duplicateFlags.status).toBe('invalid_regex');
    expect(duplicateFlags.errorMessage).toMatch(/Duplicate/i);

    const unsupportedFlag = executeRegexSearch({
      pattern: 'abc',
      flags: 'z',
      text: 'abc',
    });
    expect(unsupportedFlag.status).toBe('invalid_regex');
    expect(unsupportedFlag.errorMessage).toMatch(/Unsupported/i);
  });

  it('returns no_matches state cleanly when pattern matches nothing', () => {
    const res = executeRegexSearch({
      pattern: '\\bXYZ-\\d+\\b',
      flags: 'g',
      text: 'Order INV-1024 only',
    });
    expect(res.status).toBe('no_matches');
    expect(res.matches).toHaveLength(0);
    expect(res.matchCoveragePercent).toBe(0);
  });

  it('extracts numbered capture groups, named groups, and unmatched optional groups', () => {
    const numbered = executeRegexSearch({
      pattern: '(\\w+)@(\\w+\\.\\w+)',
      flags: 'g',
      text: 'user@example.com',
    });

    expect(numbered.status).toBe('success');
    expect(numbered.captureGroupCount).toBe(2);
    expect(numbered.capturedValueCount).toBe(2);
    expect(numbered.matches[0].value).toBe('user@example.com');
    expect(numbered.matches[0].groups).toEqual([
      { number: 1, name: null, value: 'user', matched: true },
      { number: 2, name: null, value: 'example.com', matched: true },
    ]);

    const namedWithOptional = executeRegexSearch({
      pattern: '\\bINV-(?<id>\\d{4})(?:-(?<region>[A-Z]{2}))?\\b',
      flags: 'g',
      text: 'INV-1024 and INV-2048-EU',
    });

    expect(namedWithOptional.captureGroupCount).toBe(2);
    // Match 1 has 1 matched group + 1 unmatched optional group; Match 2 has 2 matched groups => 3 captured values
    expect(namedWithOptional.capturedValueCount).toBe(3);
    expect(namedWithOptional.matches[0].groups).toEqual([
      { number: 1, name: 'id', value: '1024', matched: true },
      { number: 2, name: 'region', value: null, matched: false },
    ]);
    expect(namedWithOptional.matches[1].groups).toEqual([
      { number: 1, name: 'id', value: '2048', matched: true },
      { number: 2, name: 'region', value: 'EU', matched: true },
    ]);
  });

  it('handles zero-length matches safely without infinite loops and respects Unicode surrogate pairs', () => {
    const asciiZero = executeRegexSearch({
      pattern: 'a*',
      flags: 'g',
      text: 'aba',
    });
    expect(asciiZero.status).toBe('success');
    // At index 0 -> 'a', index 1 -> '' (before b), index 2 -> 'a', index 3 -> '' (end)
    expect(asciiZero.matches.map((m) => [m.startIndex, m.endIndex, m.value])).toEqual([
      [0, 1, 'a'],
      [1, 1, ''],
      [2, 3, 'a'],
      [3, 3, ''],
    ]);

    // On astral emoji "🚀" (length 2 UTF-16 code units), /(?:)/gu must match at 0 and 2, skipping index 1
    const unicodeZero = executeRegexSearch({
      pattern: '(?:)',
      flags: 'gu',
      text: '🚀',
    });
    expect(unicodeZero.matches.map((m) => m.startIndex)).toEqual([0, 2]);
  });

  it('calculates UTF-16 Match Coverage accurately including empty text', () => {
    const res = executeRegexSearch({
      pattern: '\\d+',
      flags: 'g',
      text: 'ab12cd34ef', // length 10, matched '12' + '34' = 4 => 40%
    });
    expect(res.matchedCharCount).toBe(4);
    expect(res.textLength).toBe(10);
    expect(res.matchCoveragePercent).toBeCloseTo(40, 5);

    const emptyTextRes = executeRegexSearch({
      pattern: '\\d+',
      flags: 'g',
      text: '',
    });
    expect(emptyTextRes.matchCoveragePercent).toBeNull();
  });

  it('enforces pattern-length, input-size, and displayed-matches limits', () => {
    const longPattern = 'a'.repeat(MAX_PATTERN_LENGTH + 1);
    const patLimitRes = executeRegexSearch({
      pattern: longPattern,
      flags: 'g',
      text: 'aaa',
    });
    expect(patLimitRes.status).toBe('limit_exceeded');
    expect(patLimitRes.limitType).toBe('pattern');
    expect(patLimitRes.isIncomplete).toBe(true);

    const longText = 'x'.repeat(MAX_TEXT_LENGTH + 1);
    const textLimitRes = executeRegexSearch({
      pattern: 'x',
      flags: 'g',
      text: longText,
    });
    expect(textLimitRes.status).toBe('limit_exceeded');
    expect(textLimitRes.limitType).toBe('text');
    expect(textLimitRes.isIncomplete).toBe(true);

    const manyMatchesText = 'a'.repeat(MAX_DISPLAYED_MATCHES + 50);
    const truncatedRes = executeRegexSearch({
      pattern: 'a',
      flags: 'g',
      text: manyMatchesText,
    });
    expect(truncatedRes.status).toBe('success');
    expect(truncatedRes.matches).toHaveLength(MAX_DISPLAYED_MATCHES);
    expect(truncatedRes.isTruncated).toBe(true);
    expect(truncatedRes.isIncomplete).toBe(true);
  });

  it('toggles flags without duplicates and formats clipboard output', () => {
    let flags = 'g';
    flags = toggleRegexFlag(flags, 'i');
    expect(flags).toBe('gi');
    flags = toggleRegexFlag(flags, 'm');
    expect(flags).toBe('gim');
    flags = toggleRegexFlag(flags, 'i');
    expect(flags).toBe('gm');

    const clip = formatMatchesForClipboard([{ value: 'INV-1024' }, { value: 'INV-2048' }]);
    expect(clip).toBe('INV-1024\nINV-2048');
  });

  it('builds safe highlight segments preserving raw HTML strings without executing or mutating text', () => {
    const raw = 'Safe <img src=x onerror=alert(1)> and <b>bold</b>';
    const res = executeRegexSearch({
      pattern: '<[^>]+>',
      flags: 'g',
      text: raw,
    });
    const segments = buildHighlightSegments(raw, res.matches);
    const reconstructed = segments.map((s) => s.text).join('');
    expect(reconstructed).toBe(raw);
    expect(segments.filter((s) => s.type === 'match').map((s) => s.text)).toEqual([
      '<img src=x onerror=alert(1)>',
      '<b>',
      '</b>',
    ]);
  });
});

describe('Web Worker Isolation, Timeout Termination, and Stale-Result Prevention', () => {
  it('terminates a timed-out worker and recreates a fresh worker for subsequent runs', async () => {
    vi.useFakeTimers();
    try {
      const createdWorkers = [];
      let shouldHang = true;

      const mockFactory = () => {
        const mockWorker = {
          onmessage: null,
          onerror: null,
          terminated: false,
          postMessage(payload) {
            if (!shouldHang) {
              setTimeout(() => {
                if (!mockWorker.terminated && mockWorker.onmessage) {
                  mockWorker.onmessage({
                    data: {
                      requestId: payload.requestId,
                      result: executeRegexSearch(payload),
                    },
                  });
                }
              }, 5);
            }
            // When shouldHang is true, never posts back (simulates catastrophic backtracking)
          },
          terminate() {
            mockWorker.terminated = true;
          },
        };
        createdWorkers.push(mockWorker);
        return mockWorker;
      };

      const controller = new RegexWorkerController({
        timeoutMs: 200,
        workerFactory: mockFactory,
      });

      const hungPromise = controller.run({
        pattern: '(a+)+$',
        flags: '',
        text: 'aaaaaaaaaaaaaaaaaaaaaaaaaaaa!',
      });

      await vi.advanceTimersByTimeAsync(210);
      const timeoutResult = await hungPromise;

      expect(timeoutResult.status).toBe('timeout');
      expect(timeoutResult.isIncomplete).toBe(true);
      expect(createdWorkers[0].terminated).toBe(true);
      expect(controller.workerTerminationCount).toBe(1);
      // Fresh standby worker was recreated
      expect(createdWorkers.length).toBe(2);

      // Next valid query succeeds on the recreated worker
      shouldHang = false;
      const recoveryPromise = controller.run({
        pattern: '\\d+',
        flags: 'g',
        text: 'Recovered 99',
      });
      await vi.advanceTimersByTimeAsync(10);
      const recovered = await recoveryPromise;

      expect(recovered.status).toBe('success');
      expect(recovered.matches[0].value).toBe('99');

      controller.dispose();
    } finally {
      vi.useRealTimers();
    }
  });

  it('prevents stale results when a newer request supersedes an earlier in-flight request', async () => {
    const createdWorkers = [];
    const mockFactory = () => {
      const worker = {
        onmessage: null,
        onerror: null,
        terminated: false,
        postMessage(payload) {
          const delay = payload.pattern === 'SLOW' ? 80 : 10;
          setTimeout(() => {
            if (!worker.terminated && worker.onmessage) {
              worker.onmessage({
                data: {
                  requestId: payload.requestId,
                  result: executeRegexSearch({
                    pattern: payload.pattern === 'SLOW' ? 'old' : 'new',
                    flags: 'g',
                    text: payload.text,
                  }),
                },
              });
            }
          }, delay);
        },
        terminate() {
          worker.terminated = true;
        },
      };
      createdWorkers.push(worker);
      return worker;
    };

    const controller = new RegexWorkerController({
      timeoutMs: 1000,
      workerFactory: mockFactory,
    });

    const firstRun = controller.run({
      pattern: 'SLOW',
      flags: 'g',
      text: 'old and new',
    });

    const secondRun = controller.run({
      pattern: 'FAST',
      flags: 'g',
      text: 'old and new',
    });

    const [firstRes, secondRes] = await Promise.all([firstRun, secondRun]);

    expect(firstRes.stale).toBe(true);
    expect(firstRes.status).toBe('cancelled');
    expect(createdWorkers[0].terminated).toBe(true);

    expect(secondRes.stale).toBe(false);
    expect(secondRes.status).toBe('success');
    expect(secondRes.matches[0].value).toBe('new');

    controller.dispose();
  });
});

describe('Pattern Library & Explainer Integrity', () => {
  it('verifies every built-in Pattern Library and Interactive Example preset compiles and matches its sample text', () => {
    for (const preset of [...PATTERN_LIBRARY, ...INTERACTIVE_EXAMPLES]) {
      const res = executeRegexSearch({
        pattern: preset.pattern,
        flags: preset.flags,
        text: preset.sampleText,
      });
      expect(res.status, `Preset ${preset.id} should match its sampleText`).toBe('success');
      expect(res.totalMatchesFound).toBeGreaterThan(0);
    }
  });

  it('distinguishes curated preset explanations from partial custom pattern breakdowns', () => {
    const curated = explainRegexPattern({
      pattern: PATTERN_LIBRARY[0].pattern,
      flags: 'g',
    });
    expect(curated.mode).toBe('curated');

    const partial = explainRegexPattern({
      pattern: '(?<=USD)\\s*\\d{2,4}',
      flags: 'g',
    });
    expect(partial.mode).toBe('partial');
    expect(partial.hasAdvancedConstructs).toBe(true);
  });
});
