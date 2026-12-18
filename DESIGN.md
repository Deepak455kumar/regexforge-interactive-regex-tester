# RegexForge v0.1.0 — Architecture & Visual Design Specification

## 1. Visual Design System (Approved Dual Glassmorphism)

RegexForge implements the approved Light and Dark glassmorphism design reference (`docs/approved-ui-reference.png`) using semantic CSS custom properties (`src/styles/app.css`) without external UI component libraries.

### Light Mode (`[data-theme="light"]`)
- **Canvas & Ambient Layer**: Frosted pearl-lavender canvas (`#f2f4fe`) with soft radial ambient gradients in lavender (`rgba(167, 139, 250, 0.34)`), pale cyan (`rgba(103, 232, 249, 0.28)`), and soft periwinkle.
- **Glass Cards**: Translucent white surfaces (`rgba(255, 255, 255, 0.72)`), controlled backdrop blur (`blur(18px) saturate(140%)`), crisp white top borders, and soft indigo elevation shadows.
- **Accents & Hierarchy**: Deep indigo-navy primary text (`#1e1b4b`), violet-to-magenta primary Run CTA (`#7c3aed` → `#c026d3`), and mint-emerald match pills (`#064e3b` text over translucent emerald fill) for high contrast.

### Dark Mode (`[data-theme="dark"]`)
- **Canvas & Ambient Layer**: Midnight navy base (`#060b19`) with restrained cyan/teal and violet ambient aurora glows.
- **Glass Cards**: Deep translucent navy panels (`rgba(12, 21, 44, 0.72)`), `blur(18px)`, subtle cyan edge highlights (`rgba(56, 189, 248, 0.24)`), and deep elevation shadows without excessive neon glare.
- **Accents & Hierarchy**: Crisp slate-white typography (`#f1f5f9`), cyan-to-sky primary Run CTA (`#06b6d4` → `#0284c7`), teal-accented active navigation pills, and emerald-mint match highlights (`#ecfdf5`).

### Theme Switching & Motion Accessibility
- Only the selected theme key (`regexforge-theme`) is stored in `localStorage`.
- Regex patterns and user test text are **never** persisted across reloads.
- `@media (prefers-reduced-motion: reduce)` disables non-essential transitions and animations automatically.

---

## 2. Three-Column Desktop Layout & Responsive Reflow

1. **Header Bar**: Brand emblem (`</>`), `RegexForge` wordmark, subtitle (`Interactive Regular Expression Tester`), `Examples`, `Cheat Sheet`, accessible `role="switch"` Light/Dark pill toggle, and `About`.
2. **Left Sidebar**: Primary view switcher (`Regex Tester`, `Pattern Library`, `Cheat Sheet`, `Examples`, `About`) plus instant one-click **Popular Patterns** (`Email Address`, `Phone Number`, `Date (YYYY-MM-DD)`, `URL`, `IP Address (IPv4)`).
3. **Central Workspace**:
   - Pattern editor with live character counter (`0–500`), pattern copy button, and `g`, `i`, `m`, `s`, `u` flag toggles.
   - Synchronized two-layer Test Text editor (zero-layout-shift `<mark>` highlight backdrop + editable `<textarea>`) preserving raw whitespace, line breaks, and Unicode sequences without `dangerouslySetInnerHTML`.
   - Four dynamic summary cards (`Matches Found`, `Capture Groups`, `Execution Time`, `Match Coverage`).
   - Scrollable `Match Details` table reporting UTF-16 `Start`, `End`, `Length`, and numbered/named/optional `Capture Groups`.
4. **Right Panel (`Pattern Explanation`)**: Displays formula preview, active flag descriptions, verified token breakdowns for built-in presets, clearly labeled partial lexical breakdowns for custom user expressions, use cases, and semantic limitations.

### Responsive Breakpoints
- **`>= 1201px` (Desktop `1920×1080`, `1366×768`)**: Full three-column workspace (`232px` sidebar | flexible center | `316px` explanation panel).
- **`961px – 1200px` (`1024×768`)**: Two-column primary row (sidebar + tester) with the explanation panel spanning full width underneath.
- **`681px – 960px` (`768×1024` Tablet)**: Single-column vertical stack with horizontal wrap navigation and `2×2` summary stat cards.
- **`<= 680px` & `<= 420px` (`390×844`, `320×700` Mobile)**: Compact vertical stack, full-width Touch-friendly controls, scrollable match table container, and zero page-level horizontal overflow.

---

## 3. Isolated Web Worker Execution & Safety Model

Catastrophic backtracking in user-provided regular expressions (such as `(a+)+$`) can lock a single-threaded JavaScript event loop. RegexForge mitigates UI freezes using a dedicated module Web Worker (`src/engine/regex.worker.js`) managed by `RegexWorkerController` (`src/engine/workerController.js`):

- **Input & Output Guardrails**:
  - Maximum pattern length: `500` UTF-16 code units.
  - Maximum test text length: `20,000` UTF-16 code units.
  - Maximum displayed matches: `500` (results exceeding 500 matches halt cleanly and display an explicit incomplete-result notice).
- **Hard Worker Timeout & Recreation**:
  - Each execution starts a `1,000 ms` watchdog timer on the main thread.
  - If the worker fails to respond within `1,000 ms`, the controller invokes `worker.terminate()` (physically halting the OS/browser worker thread rather than merely ignoring its callback) and immediately instantiates a clean standby worker.
- **Stale-Result Prevention**:
  - Every request receives a monotonically increasing `requestId`.
  - Editing the pattern, flags, or test text immediately invalidates any in-flight request and terminates any busy worker so outdated results can never overwrite newer input.
- **Zero-Length Unicode Safety**:
  - When a global regex matches an empty string (`match.length === 0`), `regex.lastIndex` advances via ECMAScript `AdvanceStringIndex` logic (`advanceStringIndex`), stepping by `2` UTF-16 code units across astral surrogate pairs when the `u` flag is active so loops cannot stall or split surrogate pairs.
