import React, { useMemo, useRef } from 'react';
import { Icon } from './Icons.jsx';
import {
  MAX_PATTERN_LENGTH,
  MAX_TEXT_LENGTH,
  SUPPORTED_FLAGS,
} from '../engine/constants.js';
import { buildHighlightSegments } from '../engine/regexEngine.js';

function formatExecutionTime(ms, status) {
  if (status === 'idle' || status === 'invalid_regex' || status === 'limit_exceeded') {
    return '0.00ms';
  }
  if (typeof ms !== 'number' || Number.isNaN(ms)) {
    return '0.00ms';
  }
  if (ms > 0 && ms < 0.01) {
    return '<0.01ms';
  }
  return `${ms.toFixed(2)}ms`;
}

function formatCoverage(percent, status) {
  if (percent === null || percent === undefined) {
    return 'N/A';
  }
  if (status === 'invalid_regex' || status === 'timeout' || status === 'limit_exceeded') {
    return '0.00%';
  }
  return `${percent.toFixed(2)}%`;
}

export function TesterWorkspace({
  pattern,
  flags,
  text,
  result,
  isRunning,
  isStale,
  feedback,
  onPatternChange,
  onToggleFlag,
  onTextChange,
  onRun,
  onClear,
  onLoadSample,
  onPaste,
  onCopyPattern,
  onCopyMatches,
}) {
  const backdropRef = useRef(null);
  const textareaRef = useRef(null);

  const handleScroll = () => {
    if (backdropRef.current && textareaRef.current) {
      backdropRef.current.scrollTop = textareaRef.current.scrollTop;
      backdropRef.current.scrollLeft = textareaRef.current.scrollLeft;
    }
  };

  const handleKeyDown = (event) => {
    if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
      event.preventDefault();
      onRun();
    }
  };

  const activeMatches = useMemo(() => {
    if (isStale || !result || result.status !== 'success') {
      return [];
    }
    return result.matches || [];
  }, [isStale, result]);

  const segments = useMemo(() => {
    if (text.length > MAX_TEXT_LENGTH) {
      return [{ type: 'text', text, startIndex: 0, endIndex: text.length }];
    }
    return buildHighlightSegments(text, activeMatches);
  }, [text, activeMatches]);

  const status = result?.status || 'idle';
  const matches = result?.matches || [];
  const hasGroupsInPattern = (result?.captureGroupCount || 0) > 0;
  const isPatternOverLimit = pattern.length > MAX_PATTERN_LENGTH;
  const isTextOverLimit = text.length > MAX_TEXT_LENGTH;

  return (
    <section
      className="rf-workspace glass-card"
      aria-label="Regex testing workspace"
      onKeyDown={handleKeyDown}
    >
      {/* Workspace Header */}
      <div className="rf-workspace-header">
        <div className="rf-workspace-title-group">
          <span className="rf-play-badge" aria-hidden="true">
            <Icon name="play" size={14} />
          </span>
          <h1 className="rf-workspace-title">Test Your Regular Expression</h1>
          {isRunning && (
            <span className="rf-running-pill" role="status" aria-live="polite" data-testid="worker-running-badge">
              Running…
            </span>
          )}
        </div>

        <div className="rf-workspace-actions">
          <button
            type="button"
            className="rf-btn-secondary"
            onClick={onClear}
            data-testid="clear-button"
          >
            <Icon name="refresh" size={14} />
            <span>Clear</span>
          </button>

          <button
            type="button"
            className="rf-btn-run"
            onClick={onRun}
            data-testid="run-button"
          >
            <Icon name="play" size={13} />
            <span>Run (Ctrl + Enter)</span>
          </button>
        </div>
      </div>

      {/* Pattern Input + Flags Row */}
      <div className="rf-regex-controls-row">
        <div className="rf-regex-input-col">
          <div className="rf-label-row">
            <label htmlFor="regex-pattern-input" className="rf-field-label">
              Regular Expression
            </label>
            <span
              className={`rf-char-meta ${isPatternOverLimit ? 'is-over-limit' : ''}`}
              data-testid="pattern-length-counter"
            >
              {pattern.length}/{MAX_PATTERN_LENGTH}
            </span>
          </div>

          <div
            className={`rf-pattern-input-wrap ${
              status === 'invalid_regex' || isPatternOverLimit ? 'has-error' : ''
            }`}
          >
            <input
              id="regex-pattern-input"
              type="text"
              className="rf-pattern-input"
              value={pattern}
              onChange={(e) => onPatternChange(e.target.value)}
              placeholder="Enter a JavaScript regular expression, e.g. \bINV-\d{4}\b"
              spellCheck={false}
              autoCapitalize="off"
              autoComplete="off"
              autoCorrect="off"
              aria-invalid={status === 'invalid_regex' || isPatternOverLimit}
              aria-describedby={
                status === 'invalid_regex' || status === 'timeout' || status === 'limit_exceeded'
                  ? 'regex-error-banner'
                  : undefined
              }
              data-testid="pattern-input"
            />
            <button
              type="button"
              className="rf-icon-btn"
              onClick={onCopyPattern}
              aria-label="Copy regular expression pattern"
              title="Copy regular expression pattern"
              disabled={!pattern}
            >
              <Icon name="copy" size={15} />
            </button>
          </div>
        </div>

        <div className="rf-flags-col">
          <span className="rf-field-label" id="regex-flags-label">
            Flags
          </span>
          <div className="rf-flags-group" role="group" aria-labelledby="regex-flags-label">
            {SUPPORTED_FLAGS.map((item) => {
              const isActive = flags.includes(item.flag);
              return (
                <button
                  key={item.flag}
                  type="button"
                  className={`rf-flag-btn ${isActive ? 'is-active' : ''}`}
                  onClick={() => onToggleFlag(item.flag)}
                  aria-pressed={isActive}
                  aria-label={`Flag ${item.flag}: ${item.shortDesc}`}
                  title={`${item.flag} — ${item.shortDesc}: ${item.description}`}
                  data-testid={`flag-btn-${item.flag}`}
                >
                  {item.flag}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Diagnostic / Error / Timeout / Truncation Banners */}
      {(status === 'invalid_regex' ||
        status === 'timeout' ||
        status === 'limit_exceeded' ||
        status === 'worker_error') && (
        <div
          id="regex-error-banner"
          role="alert"
          className={`rf-notice-banner ${status === 'timeout' ? 'is-warning' : 'is-error'}`}
          data-testid="error-banner"
        >
          <Icon name="alert" size={16} />
          <div className="rf-notice-content">
            <strong>
              {status === 'invalid_regex' && 'Invalid Regular Expression: '}
              {status === 'timeout' && 'Incomplete Result — Execution Timed Out: '}
              {status === 'limit_exceeded' && 'Incomplete Result — Input Limit Exceeded: '}
              {status === 'worker_error' && 'Worker Error: '}
            </strong>
            <span>{result?.errorMessage}</span>
          </div>
        </div>
      )}

      {result?.isTruncated && status === 'success' && (
        <div
          role="status"
          className="rf-notice-banner is-warning"
          data-testid="truncation-banner"
        >
          <Icon name="alert" size={16} />
          <span>
            <strong>Incomplete Result:</strong> Reached the display limit of{' '}
            {result.maxMatchesLimit} matches. Refine your expression or disable <code>g</code> to
            inspect individual occurrences.
          </span>
        </div>
      )}

      {feedback && (
        <div
          role="status"
          aria-live="polite"
          className={`rf-notice-banner ${feedback.type === 'error' ? 'is-error' : 'is-success'}`}
          data-testid="action-feedback"
        >
          <Icon name={feedback.type === 'error' ? 'alert' : 'check'} size={15} />
          <span>{feedback.message}</span>
        </div>
      )}

      {/* Test Text Header & Highlighted Editor */}
      <div className="rf-test-text-section">
        <div className="rf-test-text-header">
          <label htmlFor="test-text-input" className="rf-field-label">
            Test Text
          </label>
          <div className="rf-text-toolbar">
            <button
              type="button"
              className="rf-toolbar-btn"
              onClick={onPaste}
              data-testid="paste-button"
            >
              <Icon name="clipboard" size={14} />
              <span>Paste</span>
            </button>
            <button
              type="button"
              className="rf-toolbar-btn"
              onClick={onLoadSample}
              data-testid="load-sample-button"
            >
              <Icon name="database" size={14} />
              <span>Load Sample</span>
            </button>
          </div>
        </div>

        <div className={`rf-editor-container ${isTextOverLimit ? 'has-error' : ''}`}>
          <div className="rf-editor-layered">
            <div
              ref={backdropRef}
              className="rf-highlight-backdrop"
              aria-hidden="true"
              data-testid="highlight-backdrop"
            >
              {segments.map((seg, idx) => {
                if (seg.type === 'match') {
                  return (
                    <mark
                      key={`m-${seg.startIndex}-${seg.endIndex}-${idx}`}
                      className="rf-match-mark"
                      data-testid="match-highlight"
                    >
                      {seg.text}
                    </mark>
                  );
                }
                if (seg.type === 'zero-match') {
                  return (
                    <span
                      key={`z-${seg.startIndex}-${idx}`}
                      className="rf-zero-mark"
                      data-testid="zero-match-highlight"
                      title={`Zero-length match #${seg.matchNumber} at index ${seg.startIndex}`}
                    />
                  );
                }
                return <React.Fragment key={`t-${seg.startIndex}-${idx}`}>{seg.text}</React.Fragment>;
              })}
              {text.endsWith('\n') ? '\n ' : null}
            </div>

            <textarea
              ref={textareaRef}
              id="test-text-input"
              className="rf-test-textarea"
              value={text}
              onChange={(e) => onTextChange(e.target.value)}
              onScroll={handleScroll}
              placeholder="Type or paste sample text here to test matching behavior…"
              spellCheck={false}
              data-testid="test-text-input"
            />
          </div>

          <div className="rf-editor-footer">
            <span className="rf-state-indicator" aria-live="polite" data-testid="match-status-label">
              {isRunning
                ? 'Evaluating in Web Worker…'
                : status === 'success'
                ? `${result.totalMatchesFound} ${
                    result.totalMatchesFound === 1 ? 'match' : 'matches'
                  } highlighted${result.isTruncated ? ' (incomplete — limit reached)' : ''}`
                : status === 'no_matches'
                ? 'No matches found'
                : status === 'invalid_regex'
                ? 'Syntax error in pattern'
                : status === 'timeout'
                ? 'Timed out (incomplete)'
                : status === 'limit_exceeded'
                ? 'Input limit exceeded (incomplete)'
                : 'Enter a pattern to begin'}
            </span>

            <span
              className={`rf-char-count ${isTextOverLimit ? 'is-over-limit' : ''}`}
              data-testid="text-char-count"
            >
              {text.length.toLocaleString()} {text.length === 1 ? 'character' : 'characters'}
              {isTextOverLimit ? ` (limit ${MAX_TEXT_LENGTH.toLocaleString()})` : ''}
            </span>
          </div>
        </div>
      </div>

      {/* 4 Summary Statistics Cards */}
      <div className="rf-stats-grid" aria-label="Match summary statistics">
        <div className="rf-stat-card is-matches" data-testid="stat-matches-found">
          <div className="rf-stat-icon">
            <Icon name="layers" size={20} />
          </div>
          <div className="rf-stat-body">
            <span className="rf-stat-label">Matches Found</span>
            <strong className="rf-stat-value" data-testid="stat-matches-value">
              {status === 'success' ? `${result.totalMatchesFound}${result.isTruncated ? '+' : ''}` : 0}
            </strong>
          </div>
        </div>

        <div className="rf-stat-card is-groups" data-testid="stat-capture-groups">
          <div className="rf-stat-icon">
            <Icon name="users" size={20} />
          </div>
          <div className="rf-stat-body">
            <span
              className="rf-stat-label"
              title="Number of capturing groups defined in the current regular expression"
            >
              Capture Groups
            </span>
            <strong className="rf-stat-value" data-testid="stat-groups-value">
              {result?.captureGroupCount ?? 0}
            </strong>
            {result?.capturedValueCount > 0 && (
              <span className="rf-stat-sublabel">
                {result.capturedValueCount} captured {result.capturedValueCount === 1 ? 'value' : 'values'}
              </span>
            )}
          </div>
        </div>

        <div className="rf-stat-card is-time" data-testid="stat-execution-time">
          <div className="rf-stat-icon">
            <Icon name="timer" size={20} />
          </div>
          <div className="rf-stat-body">
            <span className="rf-stat-label" title="Approximate worker execution time via performance.now()">
              Execution Time
            </span>
            <strong className="rf-stat-value" data-testid="stat-time-value">
              {formatExecutionTime(result?.executionTimeMs, status)}
            </strong>
          </div>
        </div>

        <div className="rf-stat-card is-coverage" data-testid="stat-match-coverage">
          <div className="rf-stat-icon">
            <Icon name="code" size={20} />
          </div>
          <div className="rf-stat-body">
            <span
              className="rf-stat-label"
              title="Percentage of UTF-16 test text code units covered by matched spans"
            >
              Match Coverage
            </span>
            <strong className="rf-stat-value" data-testid="stat-coverage-value">
              {formatCoverage(result?.matchCoveragePercent, status)}
            </strong>
          </div>
        </div>
      </div>

      {/* Match Details Table */}
      <div className="rf-details-section">
        <div className="rf-details-header">
          <div className="rf-details-title-wrap">
            <Icon name="table" size={16} />
            <h2 className="rf-details-title">
              Match Details ({status === 'success' ? matches.length : 0})
            </h2>
            <span className="rf-utf16-note" title="All start, end, and length values use JavaScript UTF-16 code-unit offsets">
              UTF-16 offsets
            </span>
          </div>

          <button
            type="button"
            className="rf-pill-btn rf-copy-matches-btn"
            onClick={onCopyMatches}
            disabled={matches.length === 0}
            data-testid="copy-matches-button"
          >
            <Icon name="copy" size={14} />
            <span>Copy Matches</span>
          </button>
        </div>

        {matches.length > 0 ? (
          <div className="rf-table-scroll" role="region" aria-label="Detected matches table" tabIndex={0}>
            <table className="rf-match-table" data-testid="match-details-table">
              <thead>
                <tr>
                  <th scope="col">#</th>
                  <th scope="col">Match</th>
                  <th scope="col">Start</th>
                  <th scope="col">End</th>
                  <th scope="col">Length</th>
                  {hasGroupsInPattern && <th scope="col">Capture Groups</th>}
                </tr>
              </thead>
              <tbody>
                {matches.map((m) => (
                  <tr key={`${m.matchNumber}-${m.startIndex}-${m.endIndex}`} data-testid={`match-row-${m.matchNumber}`}>
                    <td className="rf-col-num">{m.matchNumber}</td>
                    <td className="rf-col-match">
                      {m.length > 0 ? (
                        <code className="rf-table-match-pill">{m.value}</code>
                      ) : (
                        <span className="rf-empty-match-pill">(empty zero-length match)</span>
                      )}
                    </td>
                    <td className="rf-col-idx" data-testid={`match-start-${m.matchNumber}`}>
                      {m.startIndex}
                    </td>
                    <td className="rf-col-idx" data-testid={`match-end-${m.matchNumber}`}>
                      {m.endIndex}
                    </td>
                    <td className="rf-col-len" data-testid={`match-len-${m.matchNumber}`}>
                      {m.length}
                    </td>
                    {hasGroupsInPattern && (
                      <td className="rf-col-groups" data-testid={`match-groups-${m.matchNumber}`}>
                        <div className="rf-group-list">
                          {m.groups.map((grp) => (
                            <span
                              key={grp.number}
                              className={`rf-group-badge ${grp.matched ? 'is-matched' : 'is-unmatched'}`}
                            >
                              <span className="rf-group-key">
                                Group {grp.number}
                                {grp.name ? ` (${grp.name})` : ''}:
                              </span>{' '}
                              {grp.matched ? (
                                <code className="rf-group-val">{grp.value === '' ? '""' : grp.value}</code>
                              ) : (
                                <em className="rf-group-unmatched">unmatched</em>
                              )}
                            </span>
                          ))}
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="rf-empty-table-state" data-testid="no-matches-placeholder">
            <p>
              {status === 'no_matches'
                ? 'No substrings in the test text matched the current expression and flags.'
                : status === 'invalid_regex'
                ? 'Fix the syntax error above to inspect match offsets and capture groups.'
                : status === 'timeout'
                ? 'Execution timed out before completion — no match results available.'
                : status === 'limit_exceeded'
                ? 'Reduce input length within configured limits to run matching.'
                : 'Enter a regular expression and test text, then run or edit to view matches.'}
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
