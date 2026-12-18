# RegexForge — Interactive Regular Expression Tester

**Version:** `0.1.0`
**Stack:** React 18 · Vite 5 · JavaScript RegExp API · Dedicated Web Workers · Vitest · Playwright

RegexForge is an interactive, browser-native regular expression workbench designed for developers who want fast feedback, accurate UTF-16 offset inspection, capture-group breakdowns, and responsive UI execution protected from catastrophic backtracking freezes.

---

## 1. Main Features

- **Native JavaScript `RegExp` Evaluation**: Real-time debounced matching (`220 ms`) plus explicit **Run (`Ctrl + Enter`)** execution.
- **Dedicated Web Worker Isolation**: Executes user-provided regular expressions off the main UI thread with a hard **`1,000 ms` timeout**, automatic `worker.terminate()` teardown, fresh worker recreation, and stale-result invalidation.
- **Safe React Match Highlighting**: Highlights detected spans accurately across multiline and Unicode text using pure React text nodes and zero-layout-shift `<mark>` elements (never `dangerouslySetInnerHTML`).
- **Working Flag Toggles**: Interactive controls for `g`, `i`, `m`, `s`, and `u` with deduplicated canonical flag ordering.
- **Match Details & Capture Groups**: Reports 1-based match numbers, matched substrings, UTF-16 `[Start, End)` code-unit offsets, match lengths, numbered capture groups, named capture groups (`(?<name>...)`), and unmatched optional groups.
- **Dynamic Summary Statistics**: Live calculation of **Matches Found**, **Capture Groups** (capturing groups defined in the pattern, plus total captured values), **Execution Time** (`performance.now()` inside the worker), and **Match Coverage** (matched UTF-16 length ÷ total text UTF-16 length).
- **Built-in Pattern Library & Interactive Examples**: Functional presets for Email addresses, Phone numbers, ISO Dates (`YYYY-MM-DD`), HTTP/HTTPS URLs, IPv4 addresses, Invoice numbers, Numeric values, and multiline/Unicode scenarios using synthetic data.
- **Syntax Cheat Sheet & Pattern Explanation**: Interactive reference covering `\d`, `\w`, `\s`, `.`, `^`, `$`, `*`, `+`, `?`, `{n}`, `{n,m}`, `[abc]`, `[^abc]`, `(...)`, `(?:...)`, `|`, and `\b`, paired with curated preset explanations and clearly labeled partial lexical breakdowns for custom expressions.
- **Dual Glassmorphism Themes**: Approved **Light Mode** and **Dark Mode** frosted-glass themes with `prefers-reduced-motion` support and local-only theme persistence.

---

## 2. Installation & Local Startup

```powershell
# Move into the project folder
Set-Location "E:\github daily projects\18 dec\RegexForge Interactive Regex Tester"

# Install dependencies
npm install

# Start the local Vite development server
npm run dev
```

To preview the production bundle locally:

```powershell
npm run build
npm run preview
```

---

## 3. How to Use Regex Patterns

1. **Enter a Pattern**: Type a JavaScript regular expression pattern (without surrounding `/` delimiters) into the **Regular Expression** input, such as `\bINV-\d{4}\b` or `(\w+)@(\w+\.\w+)`.
2. **Select Flags**: Toggle any combination of `g`, `i`, `m`, `s`, and `u`.
3. **Provide Test Text**: Type directly into **Test Text**, click **Paste** (uses the browser Clipboard API with graceful fallback guidance if permission is denied), or click **Load Sample**.
4. **Execute & Inspect**: Results update automatically after a brief debounce or immediately when clicking **Run (`Ctrl + Enter`)**. Review highlighted matches, summary cards, UTF-16 offsets, and capture groups below, or click **Copy Matches** to copy matched substrings (one per line).

---

## 4. Supported Flags

| Flag | Name | Behavior in JavaScript `RegExp` |
| :---: | :--- | :--- |
| `g` | **Global** | Finds all successive non-overlapping matches. When `g` is off, only the first match is reported. |
| `i` | **Case-Insensitive** | Matches uppercase and lowercase characters interchangeably. |
| `m` | **Multiline** | Causes `^` and `$` to match line starts and line ends in addition to full-string boundaries (does **not** make `.` match line breaks). |
| `s` | **DotAll** | Allows `.` to match newline characters (`\n`, `\r`). |
| `u` | **Unicode** | Enables full Unicode code-point semantics, `\u{...}` / `\p{...}` escapes, and surrogate-pair-aware zero-length advancement. |

---

## 5. Pattern-Library Limitations

Built-in presets in the **Pattern Library** and **Popular Patterns** sidebar are **illustrative structural matchers**, not complete semantic validators:
- **Emails**: Does not validate full RFC 5322 quoted strings, IDN punycode domains, or mailbox deliverability.
- **Dates (`YYYY-MM-DD`)**: Constrains month (`01–12`) and day (`01–31`) ranges syntactically, but does not reject calendar-impossible dates like `2026-02-30` or validate leap years.
- **Phone Numbers**: Covers common North American / optional country-prefix formats, not all international ITU-T E.164 numbering plans.
- **URLs**: Heuristic HTTP/HTTPS matcher; use the native `new URL()` constructor for strict RFC 3986 parsing.

---

## 6. Execution Safety Model, Timeouts & Input Limits

Regular expressions executed in JavaScript's backtracking NFA engine can exhibit exponential runtimes (ReDoS / catastrophic backtracking, e.g., `(a+)+$`). RegexForge enforces layered browser-side safeguards:

- **Dedicated Web Worker**: Matching never runs on the UI rendering thread.
- **Timeout & Hard Termination (`1,000 ms`)**: Any worker run exceeding `1,000 ms` is physically terminated via `worker.terminate()`, reported as an incomplete timed-out result, and replaced by a fresh standby worker.
- **Configured MVP Limits**:
  - Maximum regex pattern length: **`500` characters** (UTF-16 code units).
  - Maximum test text length: **`20,000` characters** (UTF-16 code units).
  - Maximum displayed matches: **`500` matches** (runs hitting the cap halt safely and display an incomplete-result warning).
- **Zero-Length Match Safety**: Patterns matching empty strings (`a*`, `(?:)`, `\b`, `^`) advance `lastIndex` safely per ECMAScript `AdvanceStringIndex` so execution cannot enter an infinite loop.

> **Important Security Note**: Running inside a Web Worker prevents a slow regex from freezing the page UI, but does **not** make an untrusted regex safe for unguarded server-side Node.js execution. Always audit quantifier nesting before deploying patterns to production backends.

---

## 7. Privacy & Security

- **100% In-Browser Processing**: No backend server, no external API requests, and no telemetry or analytics scripts.
- **Zero Code Execution / Zero XSS**: Never calls `eval()` or `new Function()`, and never renders user text via `dangerouslySetInnerHTML`.
- **No Automatic Data Persistence**: Only the Light/Dark theme selection (`regexforge-theme`) is saved in `localStorage`. Patterns and test text exist strictly in volatile memory and reset on reload.

---

## 8. Automated Testing

```powershell
# Run Vitest unit and React component integration tests
npm test

# Build static production assets
npm run build

# Run Playwright Chromium end-to-end tests against the production preview server
npm run test:e2e
```

See [TESTING.md](./TESTING.md) for detailed test coverage and verification results.

---

## 9. Known Issues & MVP Boundaries

- **Partial Custom Explanations**: Arbitrary custom patterns receive a clearly labeled partial lexical token scan rather than a full hierarchical AST explanation (scheduled in [ROADMAP.md](./ROADMAP.md)).
- **UTF-16 Indexing**: Match indices, lengths, and Match Coverage reflect JavaScript's native UTF-16 code-unit indexing (an astral emoji such as `🚀` has UTF-16 length `2`).
- **Clipboard Permissions**: Browser `navigator.clipboard.readText()` requires explicit user permission in some browsers; when denied, RegexForge surfaces an actionable message advising standard `Ctrl + V` / `Cmd + V` paste inside the editor.
