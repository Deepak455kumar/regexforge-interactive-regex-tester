import {
  FLAG_ORDER,
  MAX_DISPLAYED_MATCHES,
  MAX_PATTERN_LENGTH,
  MAX_TEXT_LENGTH,
} from './constants.js';

/**
 * Toggles a single regex flag while keeping flags deduplicated and in canonical order (gimsu).
 */
export function toggleRegexFlag(currentFlags = '', flagToToggle) {
  if (!FLAG_ORDER.includes(flagToToggle)) {
    return deduplicateCanonicalFlags(currentFlags);
  }
  const active = new Set(
    String(currentFlags)
      .split('')
      .filter((ch) => FLAG_ORDER.includes(ch))
  );
  if (active.has(flagToToggle)) {
    active.delete(flagToToggle);
  } else {
    active.add(flagToToggle);
  }
  return FLAG_ORDER.filter((f) => active.has(f)).join('');
}

/**
 * Deduplicates and sorts only supported flags for UI controls.
 */
export function deduplicateCanonicalFlags(flags = '') {
  const active = new Set(
    String(flags)
      .split('')
      .filter((ch) => FLAG_ORDER.includes(ch))
  );
  return FLAG_ORDER.filter((f) => active.has(f)).join('');
}

/**
 * Validates that only supported flags (g, i, m, s, u) without duplicates are used.
 * Throws a native SyntaxError or descriptive error when invalid/unsupported flags are passed.
 */
export function validateFlags(flags = '') {
  if (typeof flags !== 'string') {
    throw new SyntaxError('Flags must be provided as a string.');
  }
  const seen = new Set();
  for (const ch of flags) {
    if (!FLAG_ORDER.includes(ch)) {
      throw new SyntaxError(`Unsupported regular expression flag "${ch}". Supported flags in RegexForge are g, i, m, s, u.`);
    }
    if (seen.has(ch)) {
      throw new SyntaxError(`Duplicate regular expression flag "${ch}".`);
    }
    seen.add(ch);
  }
}

/**
 * Advances string index for zero-length matches according to ECMAScript AdvanceStringIndex.
 * Respects surrogate pairs when Unicode mode (u) is active.
 */
export function advanceStringIndex(text, index, isUnicode) {
  if (!isUnicode) {
    return index + 1;
  }
  if (index + 1 >= text.length) {
    return index + 1;
  }
  const codePoint = text.codePointAt(index);
  return codePoint !== undefined && codePoint > 0xffff ? index + 2 : index + 1;
}

/**
 * Parses a validated JS RegExp pattern string to identify each capturing group's 1-based number
 * and optional group name (e.g., (?<year>\d{4})).
 */
export function inspectPatternCaptureGroups(pattern) {
  const groupDefs = [];
  let inCharClass = false;
  let groupNumber = 0;

  for (let i = 0; i < pattern.length; i += 1) {
    const ch = pattern[i];
    if (ch === '\\') {
      i += 1; // Skip escaped character
      continue;
    }
    if (inCharClass) {
      if (ch === ']') {
        inCharClass = false;
      }
      continue;
    }
    if (ch === '[') {
      inCharClass = true;
      continue;
    }
    if (ch === '(') {
      if (pattern[i + 1] === '?') {
        const next2 = pattern[i + 2];
        if (next2 === ':' || next2 === '=' || next2 === '!') {
          // Non-capturing or lookahead
          continue;
        }
        if (next2 === '<') {
          const next3 = pattern[i + 3];
          if (next3 === '=' || next3 === '!') {
            // Lookbehind
            continue;
          }
          // Named capturing group: (?<name>...)
          const closeBracket = pattern.indexOf('>', i + 3);
          const groupName = closeBracket !== -1 ? pattern.slice(i + 3, closeBracket) : null;
          groupNumber += 1;
          groupDefs.push({ number: groupNumber, name: groupName || null });
          if (closeBracket !== -1) {
            i = closeBracket;
          }
          continue;
        }
      } else {
        groupNumber += 1;
        groupDefs.push({ number: groupNumber, name: null });
      }
    }
  }

  return groupDefs;
}

/**
 * Formats detected matches for clipboard copy (one match per line).
 */
export function formatMatchesForClipboard(matches = []) {
  if (!Array.isArray(matches) || matches.length === 0) {
    return '';
  }
  return matches.map((m) => m.value).join('\n');
}

/**
 * Splits test text into safe plain-text and highlighted segments using UTF-16 match spans.
 * Never mutates text and never uses HTML strings.
 */
export function buildHighlightSegments(text = '', matches = []) {
  if (!text) {
    return [];
  }
  if (!Array.isArray(matches) || matches.length === 0) {
    return [{ type: 'text', text, startIndex: 0, endIndex: text.length }];
  }

  const segments = [];
  let cursor = 0;

  for (let i = 0; i < matches.length; i += 1) {
    const match = matches[i];
    const start = match.startIndex;
    const end = match.endIndex;

    if (start < cursor || start > text.length || end > text.length) {
      continue;
    }

    if (start > cursor) {
      segments.push({
        type: 'text',
        text: text.slice(cursor, start),
        startIndex: cursor,
        endIndex: start,
      });
    }

    if (end > start) {
      segments.push({
        type: 'match',
        text: text.slice(start, end),
        startIndex: start,
        endIndex: end,
        matchNumber: match.matchNumber,
      });
      cursor = end;
    } else {
      // Zero-length match marker
      segments.push({
        type: 'zero-match',
        text: '',
        startIndex: start,
        endIndex: end,
        matchNumber: match.matchNumber,
      });
    }
  }

  if (cursor < text.length) {
    segments.push({
      type: 'text',
      text: text.slice(cursor),
      startIndex: cursor,
      endIndex: text.length,
    });
  }

  return segments;
}

/**
 * Executes a regular expression against sample text using native JS RegExp semantics,
 * enforcing input limits, match count limits, and safe zero-length advancement.
 */
export function executeRegexSearch({
  pattern = '',
  flags = '',
  text = '',
  limits = {},
} = {}) {
  const maxPatternLength = limits.maxPatternLength ?? MAX_PATTERN_LENGTH;
  const maxTextLength = limits.maxTextLength ?? MAX_TEXT_LENGTH;
  const maxMatches = limits.maxMatches ?? MAX_DISPLAYED_MATCHES;

  const safePattern = typeof pattern === 'string' ? pattern : String(pattern ?? '');
  const safeText = typeof text === 'string' ? text : String(text ?? '');
  const safeFlags = typeof flags === 'string' ? flags : String(flags ?? '');
  const textLength = safeText.length;

  // Enforce pattern length limit
  if (safePattern.length > maxPatternLength) {
    return {
      status: 'limit_exceeded',
      limitType: 'pattern',
      isIncomplete: true,
      errorMessage: `Pattern length (${safePattern.length} characters) exceeds the maximum limit of ${maxPatternLength} characters.`,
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
    };
  }

  // Enforce test text length limit
  if (textLength > maxTextLength) {
    return {
      status: 'limit_exceeded',
      limitType: 'text',
      isIncomplete: true,
      errorMessage: `Test text length (${textLength.toLocaleString()} characters) exceeds the maximum limit of ${maxTextLength.toLocaleString()} characters.`,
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
    };
  }

  // Validate flags first even if pattern is empty
  try {
    validateFlags(safeFlags);
  } catch (err) {
    return {
      status: 'invalid_regex',
      isIncomplete: false,
      errorMessage: err instanceof Error ? err.message : String(err),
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
    };
  }

  // Idle state when pattern input is empty
  if (safePattern.length === 0) {
    return {
      status: 'idle',
      isIncomplete: false,
      errorMessage: null,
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
    };
  }

  const startTime = performance.now();
  let regex;
  try {
    regex = new RegExp(safePattern, safeFlags);
  } catch (err) {
    const elapsed = Math.max(0, performance.now() - startTime);
    return {
      status: 'invalid_regex',
      isIncomplete: false,
      errorMessage: err instanceof Error ? err.message : String(err),
      matches: [],
      totalMatchesFound: 0,
      isTruncated: false,
      captureGroupCount: 0,
      capturedValueCount: 0,
      groupDefinitions: [],
      executionTimeMs: elapsed,
      matchCoveragePercent: textLength === 0 ? null : 0,
      matchedCharCount: 0,
      textLength,
    };
  }

  const groupDefinitions = inspectPatternCaptureGroups(safePattern);
  const captureGroupCount = groupDefinitions.length;

  const matches = [];
  let isTruncated = false;
  let matchedCharCount = 0;
  let capturedValueCount = 0;

  const extractGroups = (execResult) => {
    const groups = [];
    for (let g = 1; g < execResult.length; g += 1) {
      const def = groupDefinitions[g - 1] || { number: g, name: null };
      const rawValue = execResult[g];
      const isMatched = rawValue !== undefined;
      if (isMatched) {
        capturedValueCount += 1;
      }
      groups.push({
        number: g,
        name: def.name,
        value: isMatched ? rawValue : null,
        matched: isMatched,
      });
    }
    const namedGroups = execResult.groups ? { ...execResult.groups } : null;
    return { groups, namedGroups };
  };

  if (!regex.global) {
    const execResult = regex.exec(safeText);
    if (execResult !== null) {
      const value = execResult[0];
      const startIndex = execResult.index;
      const matchLen = value.length;
      const endIndex = startIndex + matchLen;
      const { groups, namedGroups } = extractGroups(execResult);

      matchedCharCount += matchLen;
      matches.push({
        matchNumber: 1,
        value,
        startIndex,
        endIndex,
        length: matchLen,
        groups,
        namedGroups,
      });
    }
  } else {
    while (true) {
      const execResult = regex.exec(safeText);
      if (execResult === null) {
        break;
      }

      if (matches.length >= maxMatches) {
        isTruncated = true;
        break;
      }

      const value = execResult[0];
      const startIndex = execResult.index;
      const matchLen = value.length;
      const endIndex = startIndex + matchLen;
      const { groups, namedGroups } = extractGroups(execResult);

      matchedCharCount += matchLen;
      matches.push({
        matchNumber: matches.length + 1,
        value,
        startIndex,
        endIndex,
        length: matchLen,
        groups,
        namedGroups,
      });

      // Safely advance on zero-length matches respecting Unicode surrogate pairs
      if (matchLen === 0) {
        regex.lastIndex = advanceStringIndex(safeText, regex.lastIndex, regex.unicode);
      }
    }
  }

  const executionTimeMs = Math.max(0, performance.now() - startTime);
  const matchCoveragePercent =
    textLength === 0 ? null : Math.min(100, (matchedCharCount / textLength) * 100);

  return {
    status: matches.length > 0 ? 'success' : 'no_matches',
    isIncomplete: isTruncated,
    errorMessage: null,
    matches,
    totalMatchesFound: matches.length,
    isTruncated,
    maxMatchesLimit: maxMatches,
    captureGroupCount,
    capturedValueCount,
    groupDefinitions,
    executionTimeMs,
    matchCoveragePercent,
    matchedCharCount,
    textLength,
  };
}
