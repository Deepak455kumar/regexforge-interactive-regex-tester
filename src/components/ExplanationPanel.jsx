import React from 'react';
import { Icon } from './Icons.jsx';

export function ExplanationPanel({ pattern, explanation }) {
  return (
    <aside className="rf-explanation glass-card" aria-label="Pattern explanation">
      <div className="rf-panel-header">
        <div className="rf-panel-title-row">
          <span className="rf-panel-icon">
            <Icon name="book" size={18} />
          </span>
          <h2 className="rf-panel-title">Pattern Explanation</h2>
        </div>
        {explanation.mode === 'partial' && (
          <span className="rf-mode-badge is-partial" data-testid="partial-explanation-badge">
            Partial Breakdown
          </span>
        )}
        {explanation.mode === 'curated' && (
          <span className="rf-mode-badge is-curated" data-testid="curated-explanation-badge">
            Preset Reference
          </span>
        )}
      </div>

      <div className="rf-formula-box" data-testid="explanation-pattern-box">
        <code className="rf-formula-code">{pattern || 'No pattern entered'}</code>
      </div>

      <p className="rf-explanation-summary">{explanation.summary}</p>

      {explanation.activeFlags && explanation.activeFlags.length > 0 && (
        <div className="rf-active-flags-box" aria-label="Active regex flags">
          <span className="rf-mini-heading">Active Flags:</span>
          <div className="rf-flag-chip-list">
            {explanation.activeFlags.map((f) => (
              <span key={f.flag} className="rf-flag-chip" title={f.description}>
                <code>{f.flag}</code> {f.shortDesc}
              </span>
            ))}
          </div>
        </div>
      )}

      {explanation.tokens && explanation.tokens.length > 0 && (
        <div className="rf-token-list" role="list" aria-label="Supported token descriptions">
          {explanation.tokens.map((item, idx) => (
            <div key={`${item.token}-${idx}`} className="rf-token-row" role="listitem">
              <code className="rf-token-pill">{item.token}</code>
              <span className="rf-token-desc">{item.description}</span>
            </div>
          ))}
          {explanation.isTruncatedList && (
            <p className="rf-token-more">
              Additional tokens omitted in summary preview.
            </p>
          )}
        </div>
      )}

      <div className="rf-usecase-card">
        <div className="rf-usecase-header">
          <span className="rf-check-badge">
            <Icon name="check" size={16} />
          </span>
          <h3 className="rf-usecase-title">Use Case</h3>
        </div>
        <p className="rf-usecase-text">{explanation.useCase}</p>
      </div>

      {explanation.limitations && (
        <div className="rf-limitations-card" data-testid="explanation-limitations">
          <div className="rf-limitations-header">
            <Icon name="alert" size={14} />
            <span>Limitations &amp; Semantics</span>
          </div>
          <p className="rf-limitations-text">{explanation.limitations}</p>
        </div>
      )}
    </aside>
  );
}
