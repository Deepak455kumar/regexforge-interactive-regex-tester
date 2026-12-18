export const MAX_PATTERN_LENGTH = 500;
export const MAX_TEXT_LENGTH = 20000;
export const MAX_DISPLAYED_MATCHES = 500;
export const WORKER_TIMEOUT_MS = 1000;
export const LIVE_DEBOUNCE_MS = 220;

export const SUPPORTED_FLAGS = [
  {
    flag: 'g',
    name: 'Global',
    shortDesc: 'Global matching',
    description: 'Find all successive non-overlapping matches rather than stopping after the first match.',
  },
  {
    flag: 'i',
    name: 'Case-insensitive',
    shortDesc: 'Case-insensitive matching',
    description: 'Match uppercase and lowercase letters interchangeably.',
  },
  {
    flag: 'm',
    name: 'Multiline',
    shortDesc: 'Multiline anchors',
    description: 'Make ^ and $ match the start and end of individual lines in addition to the whole text (does not make . match newlines).',
  },
  {
    flag: 's',
    name: 'DotAll',
    shortDesc: 'Dot matches newline',
    description: 'Allow the dot (.) wildcard to match line terminator characters such as \\n and \\r.',
  },
  {
    flag: 'u',
    name: 'Unicode',
    shortDesc: 'Unicode matching',
    description: 'Treat patterns and Astral symbols as full Unicode code points rather than isolated UTF-16 code units.',
  },
];

export const FLAG_ORDER = SUPPORTED_FLAGS.map((item) => item.flag);
