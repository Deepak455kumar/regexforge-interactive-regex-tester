# RegexForge — Product Roadmap

RegexForge `v0.1.0` delivers a focused, reliable, privacy-preserving regular expression testing MVP. The enhancements below are intentionally deferred for future weekend iterations to keep the core engine lean, auditable, and maintainable.

## Planned Weekend Improvements (`v0.2.0` – `v0.4.0`)

1. **Full AST-Based Regex Explanation Engine**
   - Integrate a dedicated ECMAScript RegExp abstract syntax tree (AST) parser to generate complete hierarchical explanations for arbitrary nested groups, lookarounds, backreferences, and Unicode property escapes.
2. **Regex Syntax Tree Visualization**
   - Render interactive railroad diagrams and collapsible syntax tree views for visual debugging of complex alternations and quantifiers.
3. **Expanded Pattern Library**
   - Add domain-specific categories (semantic versioning `SemVer`, UUID v4/v7, MAC addresses, ISO-8601 timestamps with timezone offsets, log formats, and CSS color literals) with positive/negative test suites.
4. **Enhanced Multi-Color Group Highlighting**
   - Offer optional sub-highlighting of inner capturing group spans upon hovering a row in the Match Details table.
5. **Match Replacement Preview (`String.prototype.replace`)**
   - Add a dedicated substitution drawer supporting `$1`, `$<name>`, `$&`, and literal `$$` replacement templates with live diff preview.
6. **Export Results (JSON / CSV / Markdown)**
   - Allow one-click download of match tables, UTF-16 offsets, and captured group payloads as structured `.json`, `.csv`, or Markdown tables.
7. **Regex Input Syntax Highlighting**
   - Token-colorize character classes, quantifiers, anchors, and escape sequences directly inside the pattern input field.
8. **Further UI & Layout Refinements**
   - Resizable split panes on ultrawide displays and compact density toggle for large match tables.
9. **Extended Accessibility Enhancements**
   - Screen-reader match navigation shortcuts (jump between highlighted spans via keyboard) and customizable high-contrast highlight palettes.
10. **Large-Document Streaming & Performance Optimization**
    - Chunked benchmarking and virtualized match-table rendering to support higher match counts and larger log snippets without raising memory pressure.
