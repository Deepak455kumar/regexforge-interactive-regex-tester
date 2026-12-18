export const PATTERN_LIBRARY = [
  {
    id: 'email',
    name: 'Email Address',
    shortName: 'Email Address',
    category: 'Contact & Identity',
    icon: 'mail',
    popular: true,
    pattern: '\\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}\\b',
    flags: 'g',
    summary: 'Matches common ASCII email addresses containing a local username, @ separator, domain labels, and a 2+ letter top-level domain.',
    useCase: 'Matches standard email addresses like user@example.com inside prose or log files.',
    limitations:
      'Illustrative pattern only: does not cover RFC 5322 quoted local parts, internationalized domain names (IDN), or verify mailbox existence. Do not rely on regex alone for complete email validation.',
    sampleText:
      'Please contact us at support@regexforge.dev for any queries.\nYou can also reach out to admin@example.com or sales@company.co.in.\nInvalid: user@, test@com, and hello@.org.',
    tokens: [
      { token: '\\b', description: 'Word boundary (start of email token)' },
      {
        token: '[A-Za-z0-9._%+-]+',
        description: 'One or more allowed characters for the username part',
      },
      { token: '@', description: 'Literal at symbol separating user and domain' },
      {
        token: '[A-Za-z0-9.-]+',
        description: 'Domain name (letters, digits, dots, or hyphens)',
      },
      { token: '\\.', description: 'Literal dot before the top-level domain' },
      {
        token: '[A-Za-z]{2,}',
        description: 'Top-level domain with at least 2 ASCII letters',
      },
      { token: '\\b', description: 'Word boundary (end of email token)' },
    ],
  },
  {
    id: 'phone',
    name: 'Phone Number',
    shortName: 'Phone Number',
    category: 'Contact & Identity',
    icon: 'phone',
    popular: true,
    pattern: '(?:\\+\\d{1,3}[\\s.-]?)?\\(?\\d{3}\\)?[\\s.-]?\\d{3}[\\s.-]?\\d{4}\\b',
    flags: 'g',
    summary: 'Matches common 10-digit North American phone numbers with optional international country prefix, parentheses, spaces, dots, or hyphens.',
    useCase: 'Extracts formatted contact numbers such as +1 (555) 019-2834 or 555.014.8899 from support tickets.',
    limitations:
      'Illustrative format matcher: does not cover all ITU-T E.164 international numbering plans or validate whether an area code or subscriber line is assigned.',
    sampleText:
      'Support Desk: +1 (555) 019-2834 or 555-014-8899.\nRegional Office: 555.017.3412 | Direct: 5550129988.\nShort extension 1042 and incomplete 555-12 are ignored.',
    tokens: [
      {
        token: '(?:\\+\\d{1,3}[\\s.-]?)?',
        description: 'Optional country code (+1 to 3 digits) with optional separator',
      },
      { token: '\\(?\\d{3}\\)?', description: '3-digit area code with optional parentheses' },
      { token: '[\\s.-]?', description: 'Optional space, dot, or hyphen separator' },
      { token: '\\d{3}', description: '3-digit central office prefix' },
      { token: '[\\s.-]?', description: 'Optional space, dot, or hyphen separator' },
      { token: '\\d{4}\\b', description: '4-digit line number ending at a word boundary' },
    ],
  },
  {
    id: 'date',
    name: 'Date (YYYY-MM-DD)',
    shortName: 'Date (YYYY-MM-DD)',
    category: 'Dates & Identifiers',
    icon: 'calendar',
    popular: true,
    pattern: '\\b(?<year>\\d{4})-(?<month>0[1-9]|1[0-2])-(?<day>0[1-9]|[12]\\d|3[01])\\b',
    flags: 'g',
    summary: 'Matches ISO-8601 style calendar dates (YYYY-MM-DD) and extracts year, month, and day via named capturing groups.',
    useCase: 'Parses structured timestamps such as 2026-12-18 into named groups (year, month, day).',
    limitations:
      'Checks numeric ranges (month 01–12, day 01–31) only; does not reject impossible calendar dates such as 2026-02-30 or enforce leap-year rules. Use a dedicated date parser for semantic validation.',
    sampleText:
      'Release milestones: 2026-12-18 (MVP), 2027-01-15 (Beta), and 2027-03-31 (GA).\nOut-of-range dates like 2026-13-01 and 2026-00-10 are skipped.',
    tokens: [
      { token: '\\b', description: 'Word boundary before 4-digit year' },
      { token: '(?<year>\\d{4})', description: 'Named group "year": exactly 4 digits' },
      { token: '-', description: 'Literal hyphen date separator' },
      {
        token: '(?<month>0[1-9]|1[0-2])',
        description: 'Named group "month": 01 through 12',
      },
      { token: '-', description: 'Literal hyphen date separator' },
      {
        token: '(?<day>0[1-9]|[12]\\d|3[01])',
        description: 'Named group "day": 01 through 31',
      },
      { token: '\\b', description: 'Word boundary after 2-digit day' },
    ],
  },
  {
    id: 'url',
    name: 'URL (HTTP / HTTPS)',
    shortName: 'URL',
    category: 'Web & Networking',
    icon: 'link',
    popular: true,
    pattern: '\\bhttps?:\\/\\/[A-Za-z0-9.-]+(?::\\d{2,5})?(?:\\/[^\\s),.]*)?',
    flags: 'gi',
    summary: 'Matches HTTP and HTTPS web links including hostnames, optional port numbers, and URL paths or query strings.',
    useCase: 'Finds http:// and https:// endpoints in documentation, changelogs, or plain-text notes.',
    limitations:
      'Heuristic link finder: does not validate full RFC 3986 URI grammar, IPv6 host literals, or punycode domains. Use the native browser URL constructor for strict URL parsing.',
    sampleText:
      'Documentation: https://docs.regexforge.example/v1/getting-started\nLocal preview: http://127.0.0.1:4173/tester?theme=dark\nNon-HTTP protocol ignored: ftp://archive.example.org/files',
    tokens: [
      { token: '\\bhttps?', description: 'Word boundary followed by "http" with optional "s"' },
      { token: ':\\/\\/', description: 'Literal "://" scheme separator' },
      { token: '[A-Za-z0-9.-]+', description: 'Hostname characters (letters, digits, dots, hyphens)' },
      { token: '(?::\\d{2,5})?', description: 'Optional colon and 2-to-5 digit port number' },
      {
        token: '(?:\\/[^\\s),.]*)?',
        description: 'Optional slash and non-whitespace path/query characters',
      },
    ],
  },
  {
    id: 'ipv4',
    name: 'IP Address (IPv4)',
    shortName: 'IP Address (IPv4)',
    category: 'Web & Networking',
    icon: 'hash',
    popular: true,
    pattern: '\\b(?:(?:25[0-5]|2[0-4]\\d|1\\d\\d|[1-9]?\\d)\\.){3}(?:25[0-5]|2[0-4]\\d|1\\d\\d|[1-9]?\\d)\\b',
    flags: 'g',
    summary: 'Matches dotted-quad IPv4 addresses where each octet is constrained between 0 and 255.',
    useCase: 'Extracts valid IPv4 host addresses such as 192.0.2.14 or 203.0.113.255 from server access logs.',
    limitations:
      'Matches dotted-decimal IPv4 syntax only; does not match IPv6 addresses, CIDR suffixes (e.g., /24), or distinguish reserved/broadcast subnets.',
    sampleText:
      'Allowed gateways: 192.0.2.14, 198.51.100.42, and 203.0.113.255.\nLoopback: 127.0.0.1.\nInvalid octets skipped: 256.100.0.1 and 999.168.1.20.',
    tokens: [
      { token: '\\b', description: 'Leading word boundary' },
      {
        token: '(?:25[0-5]|2[0-4]\\d|1\\d\\d|[1-9]?\\d)',
        description: 'Single IPv4 octet value from 0 to 255',
      },
      { token: '(?:...\\.){3}', description: 'First three octets each followed by a literal dot' },
      { token: '(?:25[0-5]|...)', description: 'Fourth IPv4 octet (0–255)' },
      { token: '\\b', description: 'Trailing word boundary' },
    ],
  },
  {
    id: 'invoice',
    name: 'Invoice Numbers',
    shortName: 'Invoice Numbers',
    category: 'Dates & Identifiers',
    icon: 'tag',
    popular: false,
    pattern: '\\bINV-(?<number>\\d{4})(?:-(?<region>[A-Z]{2}))?\\b',
    flags: 'g',
    summary: 'Matches structured invoice identifiers (e.g., INV-1024 or INV-2048-EU) with a required 4-digit code and optional 2-letter region code.',
    useCase: 'Demonstrates named capture groups alongside an optional group that may be unmatched on certain records.',
    limitations:
      'Matches synthetic INV-XXXX(-YY) format only; real billing systems vary in prefix length, check digits, and alphanumeric rules.',
    sampleText:
      'Processed Order INV-1024 and regional shipment INV-2048-EU.\nPending audit: INV-4096-IN.\nDraft reference INV-88 (too short) was skipped.',
    tokens: [
      { token: '\\bINV-', description: 'Word boundary and literal "INV-" prefix' },
      { token: '(?<number>\\d{4})', description: 'Named group "number": 4 digits' },
      {
        token: '(?:-(?<region>[A-Z]{2}))?',
        description: 'Optional hyphen and named group "region" (2 uppercase letters)',
      },
      { token: '\\b', description: 'Trailing word boundary' },
    ],
  },
  {
    id: 'numeric',
    name: 'Numeric Values',
    shortName: 'Numeric Values',
    category: 'Data & Numbers',
    icon: 'number',
    popular: false,
    pattern: '(?<![A-Za-z0-9_])[+-]?(?:\\d+\\.\\d+|\\d+|\\.\\d+)(?:e[+-]?\\d+)?(?![A-Za-z0-9_])',
    flags: 'gi',
    summary: 'Matches integers, signed decimals, leading-dot decimals, and scientific-notation numbers.',
    useCase: 'Extracts measurements and numeric literals such as 42, -19.75, .5, and 6.02e23 from telemetry snippets.',
    limitations:
      'Does not parse locale-specific thousands separators (such as 1,000.00 or 1.000,00), hexadecimal literals (0xFF), or currency symbols.',
    sampleText:
      'Sensor readings: temp = -19.75, offset = +0.125, count = 42, ratio = .85.\nAvogadro constant approx: 6.02e23 (identifier v2 is ignored).',
    tokens: [
      {
        token: '(?<![A-Za-z0-9_])',
        description: 'Negative lookbehind ensuring number is not inside an identifier',
      },
      { token: '[+-]?', description: 'Optional plus or minus sign' },
      {
        token: '(?:\\d+\\.\\d+|\\d+|\\.\\d+)',
        description: 'Decimal number, integer, or leading-dot fraction',
      },
      {
        token: '(?:e[+-]?\\d+)?',
        description: 'Optional scientific exponent (e.g., e23 or e-4)',
      },
      {
        token: '(?![A-Za-z0-9_])',
        description: 'Negative lookahead ensuring standalone numeric token',
      },
    ],
  },
];

export const INTERACTIVE_EXAMPLES = [
  {
    id: 'ex-email-groups',
    title: 'Capture Groups: Username & Domain',
    badge: 'Capture Groups',
    pattern: '(\\w+)@(\\w+\\.\\w+)',
    flags: 'g',
    description: 'Splits simple email strings into numbered Group 1 (username) and Group 2 (domain).',
    sampleText:
      'Primary contact: user@example.com\nSecondary contact: dev_team@regexforge.org',
  },
  {
    id: 'ex-multiline-logs',
    title: 'Multiline Log Error Filter',
    badge: 'Multiline (gm)',
    pattern: '^\\[(ERROR|WARN)\\]\\s+(.+)$',
    flags: 'gm',
    description: 'Uses the multiline (m) flag so ^ and $ match the start and end of each log line.',
    sampleText:
      '[INFO] Application booted in 18ms\n[WARN] High pattern complexity threshold near limit\n[ERROR] Unclosed character class in user input\n[INFO] Worker ready',
  },
  {
    id: 'ex-dotall-block',
    title: 'Multi-line Comment Block (DotAll)',
    badge: 'DotAll (gs)',
    pattern: '\\/\\*.*?\\*\\/',
    flags: 'gs',
    description: 'Combines the s (dot matches newline) flag with lazy *? quantifier to match across line breaks.',
    sampleText:
      'const limit = 500;\n/* Synthetic block comment\n   spanning two lines */\nconst timeout = 1000; /* inline note */',
  },
  {
    id: 'ex-unicode-words',
    title: 'Unicode Symbols & Code Points',
    badge: 'Unicode (gu)',
    pattern: '\\p{Emoji_Presentation}+',
    flags: 'gu',
    description: 'Uses Unicode mode (u) to match astral emoji code points safely without splitting UTF-16 surrogate pairs.',
    sampleText:
      'Build status: 🚀 Ready | Tests: ✅ Passed | Worker Isolation: 🛡️ Active',
  },
];

export const POPULAR_PATTERNS = PATTERN_LIBRARY.filter((item) => item.popular);
