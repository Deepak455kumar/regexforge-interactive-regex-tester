import { SUPPORTED_FLAGS } from './constants.js';
import { PATTERN_LIBRARY } from '../data/patternLibrary.js';

const ESCAPE_DESCRIPTIONS = {
  d: 'Digit character (0–9)',
  D: 'Non-digit character',
  w: 'Word character (ASCII letter, digit, or underscore)',
  W: 'Non-word character',
  s: 'Whitespace character (space, tab, newline)',
  S: 'Non-whitespace character',
  b: 'Word boundary assertion',
  B: 'Non-word-boundary assertion',
  n: 'Line feed (newline) character',
  r: 'Carriage return character',
  t: 'Tab character',
};

/**
 * Scans an arbitrary custom regular expression for supported tokens without pretending
 * to be a full AST parser. Marks unsupported or advanced constructs explicitly.
 */
export function scanCustomPatternTokens(pattern = '') {
  const tokens = [];
  let hasAdvancedConstructs = false;
  const maxTokens = 14;
  let i = 0;

  while (i < pattern.length && tokens.length < maxTokens) {
    const ch = pattern[i];

    // Backslash escape sequences
    if (ch === '\\') {
      const next = pattern[i + 1];
      if (!next) {
        tokens.push({ token: '\\', description: 'Trailing backslash (incomplete escape)' });
        i += 1;
        continue;
      }
      if (next === 'p' || next === 'P') {
        // Unicode property escape \p{...}
        const closeBrace = pattern.indexOf('}', i + 2);
        const raw = closeBrace !== -1 ? pattern.slice(i, closeBrace + 1) : pattern.slice(i, i + 2);
        hasAdvancedConstructs = true;
        tokens.push({
          token: raw,
          description: 'Unicode property escape (requires u flag; advanced construct)',
        });
        i = closeBrace !== -1 ? closeBrace + 1 : i + 2;
        continue;
      }
      if (next === 'k' || /[1-9]/.test(next)) {
        hasAdvancedConstructs = true;
        tokens.push({
          token: `\\${next}`,
          description: 'Backreference to an earlier capturing group (advanced construct)',
        });
        i += 2;
        continue;
      }
      if (next === 'u' || next === 'x') {
        hasAdvancedConstructs = true;
        tokens.push({
          token: `\\${next}...`,
          description: 'Hexadecimal or Unicode code escape sequence',
        });
        i += 2;
        continue;
      }
      if (ESCAPE_DESCRIPTIONS[next]) {
        tokens.push({ token: `\\${next}`, description: ESCAPE_DESCRIPTIONS[next] });
      } else {
        tokens.push({ token: `\\${next}`, description: `Escaped literal "${next}" character` });
      }
      i += 2;
      continue;
    }

    // Character classes [...]
    if (ch === '[') {
      let end = i + 1;
      if (pattern[end] === '^') end += 1;
      if (pattern[end] === ']') end += 1;
      while (end < pattern.length && pattern[end] !== ']') {
        if (pattern[end] === '\\') end += 1;
        end += 1;
      }
      const rawClass = end < pattern.length ? pattern.slice(i, end + 1) : pattern.slice(i);
      const isNegated = rawClass.startsWith('[^');
      let nextIdx = end < pattern.length ? end + 1 : pattern.length;
      let quantSuffix = '';
      if (nextIdx < pattern.length && ['*', '+', '?'].includes(pattern[nextIdx])) {
        quantSuffix = pattern[nextIdx];
        nextIdx += 1;
      }
      const quantText =
        quantSuffix === '+'
          ? ' (one or more)'
          : quantSuffix === '*'
          ? ' (zero or more)'
          : quantSuffix === '?'
          ? ' (optional)'
          : '';
      tokens.push({
        token: `${rawClass}${quantSuffix}`,
        description: isNegated
          ? `Negated character class matching characters not in set${quantText}`
          : `Character class matching allowed set/range${quantText}`,
      });
      i = nextIdx;
      continue;
    }

    // Groups (...)
    if (ch === '(') {
      if (pattern.startsWith('(?:', i)) {
        tokens.push({ token: '(?:...)', description: 'Non-capturing group' });
        i += 3;
        continue;
      }
      if (
        pattern.startsWith('(?=', i) ||
        pattern.startsWith('(?!', i) ||
        pattern.startsWith('(?<=', i) ||
        pattern.startsWith('(?<!', i)
      ) {
        hasAdvancedConstructs = true;
        const prefix = pattern.slice(i, pattern[i + 2] === '<' ? i + 4 : i + 3);
        tokens.push({
          token: `${prefix}...)`,
          description: 'Lookaround assertion (zero-width advanced construct)',
        });
        i += prefix.length;
        continue;
      }
      if (pattern.startsWith('(?<', i)) {
        const closeAngle = pattern.indexOf('>', i + 3);
        const name = closeAngle !== -1 ? pattern.slice(i + 3, closeAngle) : 'name';
        tokens.push({
          token: `(?<${name}>...)`,
          description: `Named capturing group "${name}"`,
        });
        i = closeAngle !== -1 ? closeAngle + 1 : i + 3;
        continue;
      }
      tokens.push({ token: '(...)', description: 'Numbered capturing group' });
      i += 1;
      continue;
    }

    if (ch === ')') {
      i += 1;
      continue;
    }

    // Quantifier braces {n} or {n,m}
    if (ch === '{') {
      const braceMatch = /^\{(\d+)(,(\d*)?)?\}/.exec(pattern.slice(i));
      if (braceMatch) {
        const full = braceMatch[0];
        const min = braceMatch[1];
        const hasComma = braceMatch[2] !== undefined;
        const max = braceMatch[3];
        let desc = `Repeat exactly ${min} times`;
        if (hasComma) {
          desc = max ? `Repeat between ${min} and ${max} times` : `Repeat at least ${min} times`;
        }
        tokens.push({ token: full, description: desc });
        i += full.length;
        continue;
      }
    }

    // Single-character operators
    if (ch === '^') {
      tokens.push({ token: '^', description: 'Start of input (or line when m flag is active)' });
      i += 1;
      continue;
    }
    if (ch === '$') {
      tokens.push({ token: '$', description: 'End of input (or line when m flag is active)' });
      i += 1;
      continue;
    }
    if (ch === '.') {
      tokens.push({
        token: '.',
        description: 'Any single character except line breaks (unless s flag is active)',
      });
      i += 1;
      continue;
    }
    if (ch === '|') {
      tokens.push({ token: '|', description: 'Alternation (matches expression before or after)' });
      i += 1;
      continue;
    }
    if (ch === '*' || ch === '+' || ch === '?') {
      const lazy = pattern[i + 1] === '?';
      const tok = lazy ? `${ch}?` : ch;
      const baseDesc =
        ch === '*'
          ? 'Zero or more of preceding token'
          : ch === '+'
          ? 'One or more of preceding token'
          : 'Zero or one of preceding token (optional)';
      tokens.push({
        token: tok,
        description: lazy ? `${baseDesc} (lazy / non-greedy)` : baseDesc,
      });
      i += lazy ? 2 : 1;
      continue;
    }

    // Consecutive literal run
    let litEnd = i;
    while (
      litEnd < pattern.length &&
      !'\\[](){}^$.|*+?'.includes(pattern[litEnd])
    ) {
      litEnd += 1;
    }
    const literal = pattern.slice(i, litEnd);
    if (literal.length > 0) {
      tokens.push({
        token: literal.length > 16 ? `${literal.slice(0, 15)}…` : literal,
        description: `Literal text "${literal.length > 24 ? `${literal.slice(0, 23)}…` : literal}"`,
      });
      i = litEnd;
    } else {
      i += 1;
    }
  }

  const isTruncatedList = i < pattern.length;
  return {
    tokens,
    hasAdvancedConstructs,
    isTruncatedList,
  };
}

/**
 * Generates an honest, accurate pattern explanation for the Right Panel.
 * Uses verified curated explanations for built-in presets and clearly labeled partial
 * token breakdowns for arbitrary user-written expressions.
 */
export function explainRegexPattern({ pattern = '', flags = '', isInvalid = false, errorMessage = null } = {}) {
  const activeFlagDetails = SUPPORTED_FLAGS.filter((f) => flags.includes(f.flag));

  if (!pattern) {
    return {
      mode: 'empty',
      title: 'No Pattern Entered',
      summary: 'Type a regular expression or select a preset from the Pattern Library to inspect supported tokens and flag behavior.',
      tokens: [],
      useCase: 'Use the Popular Patterns list on the left or click Examples to load a starter expression.',
      limitations: 'Positions and lengths in RegexForge use JavaScript UTF-16 code-unit indexing.',
      activeFlags: activeFlagDetails,
      hasAdvancedConstructs: false,
    };
  }

  if (isInvalid) {
    return {
      mode: 'invalid',
      title: 'Invalid Regular Expression',
      summary: errorMessage || 'This pattern cannot be compiled by the JavaScript RegExp engine.',
      tokens: [],
      useCase: 'Check for unclosed brackets [...], unbalanced parentheses (...), trailing backslashes, or invalid quantifiers.',
      limitations: 'Browser RegExp syntax errors report the validation failure directly without fabricated character offsets.',
      activeFlags: activeFlagDetails,
      hasAdvancedConstructs: false,
    };
  }

  const knownPreset = PATTERN_LIBRARY.find((item) => item.pattern === pattern);
  if (knownPreset) {
    return {
      mode: 'curated',
      title: knownPreset.name,
      summary: knownPreset.summary,
      tokens: knownPreset.tokens,
      useCase: knownPreset.useCase,
      limitations: knownPreset.limitations,
      activeFlags: activeFlagDetails,
      hasAdvancedConstructs: false,
    };
  }

  const { tokens, hasAdvancedConstructs, isTruncatedList } = scanCustomPatternTokens(pattern);

  return {
    mode: 'partial',
    title: 'Partial Token Breakdown (Supported Syntax)',
    summary:
      'Linear scan of recognized JavaScript RegExp tokens in your custom pattern. Complex nested precedence is evaluated directly by the native JS RegExp engine.',
    tokens,
    isTruncatedList,
    useCase:
      'Custom expression evaluated inside an isolated Web Worker with UTF-16 index reporting.',
    limitations: hasAdvancedConstructs
      ? 'This pattern includes advanced constructs (such as lookarounds, backreferences, or Unicode property escapes). RegexForge provides a partial token list rather than fabricating a full syntax-tree explanation.'
      : 'Partial lexical breakdown only — full AST-based visual explanation is deferred to the project roadmap. Verify edge cases against representative test inputs.',
    activeFlags: activeFlagDetails,
    hasAdvancedConstructs,
  };
}
