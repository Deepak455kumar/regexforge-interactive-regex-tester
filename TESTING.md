# RegexForge v0.1.0 — Automated Testing & Verification Report

## 1. Test Summary

| Suite | Runner | Test Files | Passed | Failed | Skipped | Duration |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: |
| **Unit & Component Tests** | Vitest (`jsdom`) | 2 | **20** | 0 | 0 | ~3.3s |
| **End-to-End Browser Tests** | Playwright (`Chromium`) | 1 | **8** | 0 | 0 | ~9.8s |
| **Total** | | **3** | **28** | **0** | **0** | |

---

## 2. Vitest Unit & Component Coverage (`npm test`)

### `src/test/regexForge.test.js` (17 tests)
- **Basic & Global Matching**: Verifies single-match reporting when `g` is off and successive non-overlapping matches when `g` is enabled.
- **Exact UTF-16 Offset Calculation**: Verifies `\bINV-\d{4}\b` against `"Order INV-1024 and INV-2048"` produces `[6, 14)` (length `8`) and `[19, 27)` (length `8`).
- **Flag Semantics (`i`, `m`, `s`, `u`)**:
  - Confirms case-insensitive matching (`i`).
  - Distinguishes `m` (line-boundary `^` and `$` anchors without making `.` match `\n`) from `s` (`.` matches `\n`).
  - Confirms `u` flag astral emoji matching (`\u{1F680}+`) and UTF-16 code-unit lengths.
- **Invalid Pattern & Flag Validation**: Verifies native error detection for unclosed character classes (`[A-Z`), invalid leading quantifiers (`*abc`), unbalanced parentheses (`(abc`), duplicate flags (`gg`), and unsupported flags (`z`).
- **No-Match Handling**: Confirms clean `no_matches` status and `0%` coverage.
- **Capture Groups**: Verifies numbered groups (`(\w+)@(\w+\.\w+)`), named groups (`(?<id>\d{4})`), and unmatched optional groups (`(?:-(?<region>[A-Z]{2}))?`).
- **Zero-Length Match Advancement**: Verifies `a*` and `(?:)` never loop infinitely and respect surrogate pairs (`🚀`) under `gu` mode without splitting code points.
- **Match Coverage Calculation**: Confirms exact UTF-16 coverage percentage and `null` (`N/A`) handling on empty text.
- **Input, Pattern & Match Count Guardrails**: Verifies `500`-char pattern limit, `20,000`-char text limit, and `500` displayed match truncation (`isIncomplete: true`).
- **Safe Highlight Segmentation & Copy Formatting**: Verifies HTML payloads (`<img src=x onerror=alert(1)>`) remain literal text segments and `formatMatchesForClipboard` formats newline-delimited matches.
- **Web Worker Timeout & Recreation**: Verifies `RegexWorkerController` invokes `worker.terminate()` on timeout, labels the result incomplete, and spawns a fresh worker that serves subsequent queries.
- **Stale-Result Prevention**: Confirms superseding an in-flight request cancels and terminates the older worker run so stale responses cannot overwrite newer results.
- **Pattern Library & Explainer Integrity**: Executes every built-in `PATTERN_LIBRARY` and `INTERACTIVE_EXAMPLES` preset against its synthetic sample text and verifies curated vs. partial custom explanations.

### `src/test/appComponent.test.jsx` (3 tests)
- Verifies startup preset rendering, `3` highlighted email matches, and strict theme-only `localStorage` persistence (`regexforge-theme`).
- Verifies **Clear**, **Load Sample**, and honest error feedback when browser Clipboard read permission is denied on **Paste**.
- Verifies immediate execution via **`Ctrl + Enter`** keyboard shortcut and inline capture-group rendering.

---

## 3. Playwright End-to-End Browser Verification (`npm run test:e2e`)

Executed against the static production build (`npm run build` + `vite preview` on `http://127.0.0.1:4173`) using headless Chromium:

### `e2e/regexforge.spec.js` (8 tests)
1. **Startup, Light/Dark Glassmorphism & Theme Persistence**: Confirms `backdrop-filter: blur(...)`, Light-to-Dark toggle, theme persistence across `page.reload()`, and non-persistence of temporary user text.
2. **Invoice Pattern, Highlighting & UTF-16 Table**: Verifies `\bINV-\d{4}\b` highlights `INV-1024` and `INV-2048`, displays `59.26%` Match Coverage, and populates exact `Start`, `End`, and `Length` cells.
3. **Interactive Flag Toggles (`g`, `i`, `m`, `s`, `u`)**: Exercises all 5 flag buttons in the live UI and verifies match count updates.
4. **Numbered, Named & Unmatched Optional Groups**: Verifies `(\w+)@(\w+\.\w+)` and Pattern Library `Invoice Numbers` group badges (`Group 1 (number): 1024`, `unmatched`, `Group 2 (region): EU`).
5. **Navigation & Actions**: Exercises sidebar `Popular Patterns` (`Phone Number`, `Date`, `URL`, `IPv4`), **Clear**, **Load Sample**, **Examples**, **Cheat Sheet**, and **About**.
6. **Invalid Regex Alerts & XSS Safety**: Confirms `[A-Z` triggers the accessible error alert and `<img src=x onerror="window.__xss=1">` executes zero JavaScript and creates zero DOM `<img>` nodes.
7. **Live Catastrophic Backtracking Timeout & Recovery**: Runs `(a+)+$` against `aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa!` in the bundled production Web Worker, verifies the `1,000 ms` timeout alert fires while keeping the page responsive, and verifies immediate recovery on `\d+` against `"Worker recovered 2026"`.
8. **Responsive Layout Audit (6 Viewports)**: Verifies visibility and zero horizontal overflow (`scrollWidth <= innerWidth`) across `1920×1080`, `1366×768`, `1024×768`, `768×1024`, `390×844`, and `320×700`.

---

## 4. Reproducing All Verification Checks

```powershell
Set-Location "E:\github daily projects\18 dec\RegexForge Interactive Regex Tester"
npm test
npm run build
npm run test:e2e
```
