import React from 'react';
import { Icon } from './Icons.jsx';
import { PATTERN_LIBRARY, INTERACTIVE_EXAMPLES } from '../data/patternLibrary.js';
import { CHEAT_SHEET_SECTIONS } from '../data/cheatSheet.js';
import {
  MAX_DISPLAYED_MATCHES,
  MAX_PATTERN_LENGTH,
  MAX_TEXT_LENGTH,
  SUPPORTED_FLAGS,
  WORKER_TIMEOUT_MS,
} from '../engine/constants.js';

function BackToTesterBar({ title, subtitle, onBack }) {
  return (
    <div className="rf-subview-topbar">
      <div>
        <h1 className="rf-workspace-title">{title}</h1>
        {subtitle && <p className="rf-subview-subtitle">{subtitle}</p>}
      </div>
      <button type="button" className="rf-btn-secondary" onClick={onBack}>
        <Icon name="arrow-left" size={15} />
        <span>Back to Tester</span>
      </button>
    </div>
  );
}

export function PatternLibraryView({ onSelectPreset, onBack }) {
  return (
    <section className="rf-workspace glass-card" aria-label="Pattern Library">
      <BackToTesterBar
        title="Pattern Library"
        subtitle="Curated JavaScript RegExp presets with synthetic test data and documented validation boundaries."
        onBack={onBack}
      />

      <div className="rf-notice-banner is-info">
        <Icon name="info" size={16} />
        <span>
          Regular expressions verify textual shape, not full semantic validity. Combine regex
          filtering with dedicated parsers (such as <code>new URL()</code>, date libraries, or
          verification emails) in production applications.
        </span>
      </div>

      <div className="rf-library-grid">
        {PATTERN_LIBRARY.map((preset) => (
          <article
            key={preset.id}
            className="rf-library-card"
            data-testid={`library-card-${preset.id}`}
          >
            <div className="rf-library-card-head">
              <div className="rf-library-card-title-wrap">
                <span className="rf-preset-icon">
                  <Icon name={preset.icon} size={16} />
                </span>
                <div>
                  <h2 className="rf-library-card-title">{preset.name}</h2>
                  <span className="rf-library-category">{preset.category}</span>
                </div>
              </div>
              <span className="rf-flag-chip">
                Flags: <code>{preset.flags || 'none'}</code>
              </span>
            </div>

            <div className="rf-code-snippet">
              <code>{preset.pattern}</code>
            </div>

            <p className="rf-library-desc">{preset.summary}</p>

            <div className="rf-library-limit">
              <strong>Known limitations:</strong> {preset.limitations}
            </div>

            <div className="rf-library-actions">
              <button
                type="button"
                className="rf-btn-primary"
                onClick={() => onSelectPreset(preset)}
                data-testid={`load-preset-${preset.id}`}
              >
                <Icon name="play" size={13} />
                <span>Load Pattern &amp; Sample</span>
              </button>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

export function CheatSheetView({ onInsertToken, onTryPattern, onBack }) {
  return (
    <section className="rf-workspace glass-card" aria-label="Regular Expression Cheat Sheet">
      <BackToTesterBar
        title="JavaScript RegExp Cheat Sheet"
        subtitle="Supported character classes, anchors, quantifiers, groups, and flags in RegexForge."
        onBack={onBack}
      />

      <div className="rf-cheatsheet-sections">
        {CHEAT_SHEET_SECTIONS.map((section) => (
          <div key={section.category} className="rf-cheat-group">
            <h2 className="rf-cheat-group-title">{section.category}</h2>
            <div className="rf-cheat-grid">
              {section.items.map((item) => (
                <div key={item.token} className="rf-cheat-card">
                  <div className="rf-cheat-card-top">
                    <code className="rf-token-pill">{item.token}</code>
                    <span className="rf-cheat-item-title">{item.title}</span>
                  </div>
                  <p className="rf-cheat-desc">{item.description}</p>
                  <div className="rf-cheat-footer">
                    <span className="rf-cheat-example">
                      <code>{item.examplePattern}</code> — {item.exampleMatch}
                    </span>
                    <button
                      type="button"
                      className="rf-btn-ghost"
                      onClick={() => onInsertToken(item.token)}
                      title={`Append ${item.token} to current pattern`}
                    >
                      Insert
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}

        <div className="rf-cheat-group">
          <h2 className="rf-cheat-group-title">Supported Flags</h2>
          <div className="rf-cheat-grid">
            {SUPPORTED_FLAGS.map((f) => (
              <div key={f.flag} className="rf-cheat-card">
                <div className="rf-cheat-card-top">
                  <code className="rf-token-pill">{f.flag}</code>
                  <span className="rf-cheat-item-title">{f.name}</span>
                </div>
                <p className="rf-cheat-desc">{f.description}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

export function ExamplesView({ onLoadExample, onBack }) {
  return (
    <section className="rf-workspace glass-card" aria-label="Interactive Regex Examples">
      <BackToTesterBar
        title="Interactive Examples"
        subtitle="Explore capturing groups, multiline log filtering, dot-all spans, and Unicode code-point matching."
        onBack={onBack}
      />

      <div className="rf-library-grid">
        {INTERACTIVE_EXAMPLES.map((example) => (
          <article
            key={example.id}
            className="rf-library-card"
            data-testid={`example-card-${example.id}`}
          >
            <div className="rf-library-card-head">
              <h2 className="rf-library-card-title">{example.title}</h2>
              <span className="rf-flag-chip">{example.badge}</span>
            </div>

            <div className="rf-code-snippet">
              <code>
                /{example.pattern}/{example.flags}
              </code>
            </div>

            <p className="rf-library-desc">{example.description}</p>

            <pre className="rf-sample-preview">{example.sampleText}</pre>

            <div className="rf-library-actions">
              <button
                type="button"
                className="rf-btn-primary"
                onClick={() => onLoadExample(example)}
                data-testid={`load-example-${example.id}`}
              >
                <Icon name="play" size={13} />
                <span>Open in Tester</span>
              </button>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

export function AboutView({ onBack }) {
  return (
    <section className="rf-workspace glass-card" aria-label="About RegexForge">
      <BackToTesterBar
        title="About RegexForge v0.1.0"
        subtitle="Privacy-first, browser-native regular expression workbench built with React, Vite, and isolated Web Workers."
        onBack={onBack}
      />

      <div className="rf-about-grid">
        <div className="rf-about-card">
          <h2>Isolated Web Worker Safety</h2>
          <p>
            User-supplied regular expressions execute inside a dedicated Web Worker rather than on
            the UI thread. If catastrophic backtracking exceeds the{' '}
            <strong>{WORKER_TIMEOUT_MS.toLocaleString()} ms</strong> safety budget, RegexForge hard-terminates
            the worker via <code>worker.terminate()</code> and spawns a clean replacement worker so
            the interface stays responsive.
          </p>
        </div>

        <div className="rf-about-card">
          <h2>Configured MVP Guardrails</h2>
          <ul className="rf-about-list">
            <li>
              Maximum pattern length: <strong>{MAX_PATTERN_LENGTH.toLocaleString()}</strong> UTF-16
              characters
            </li>
            <li>
              Maximum test text length: <strong>{MAX_TEXT_LENGTH.toLocaleString()}</strong> UTF-16
              characters
            </li>
            <li>
              Maximum displayed matches: <strong>{MAX_DISPLAYED_MATCHES.toLocaleString()}</strong>{' '}
              per run (truncation clearly labeled)
            </li>
            <li>
              Execution timeout: <strong>{WORKER_TIMEOUT_MS.toLocaleString()} ms</strong> hard
              termination threshold
            </li>
          </ul>
        </div>

        <div className="rf-about-card">
          <h2>UTF-16 Indexing &amp; Unicode</h2>
          <p>
            Match start indices, end indices, lengths, and Match Coverage percentages use native
            JavaScript UTF-16 code-unit offsets (matching <code>String.prototype.slice</code> and{' '}
            <code>RegExp.prototype.exec</code>). Zero-length matches advance safely using
            ECMAScript <code>AdvanceStringIndex</code> semantics, respecting surrogate pairs when
            the <code>u</code> flag is enabled.
          </p>
        </div>

        <div className="rf-about-card">
          <h2>Strict Local Privacy</h2>
          <p>
            All regex compilation and text matching remain 100% inside your browser. RegexForge uses
            no backend servers, no analytics trackers, no <code>eval()</code>, and no unsafe HTML
            injection. Only your Light/Dark theme choice is saved in <code>localStorage</code>;
            patterns and test text are never persisted automatically.
          </p>
        </div>
      </div>
    </section>
  );
}
