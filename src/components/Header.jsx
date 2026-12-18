import React from 'react';
import { Icon } from './Icons.jsx';

export function Header({ activeView, onNavigate, theme, onToggleTheme }) {
  const isDark = theme === 'dark';

  return (
    <header className="rf-header glass-surface" role="banner">
      <div className="rf-brand-group">
        <button
          type="button"
          className="rf-brand-button"
          onClick={() => onNavigate('tester')}
          aria-label="RegexForge Home — Return to Regex Tester"
        >
          <span className="rf-logo-badge" aria-hidden="true">
            <Icon name="code" size={20} />
          </span>
          <span className="rf-brand-title">
            <span className="rf-brand-regex">Regex</span>
            <span className="rf-brand-forge">Forge</span>
          </span>
        </button>
        <span className="rf-brand-divider" aria-hidden="true">
          |
        </span>
        <p className="rf-brand-subtitle">Interactive Regular Expression Tester</p>
      </div>

      <div className="rf-header-actions" role="navigation" aria-label="Quick navigation and theme">
        <button
          type="button"
          className={`rf-pill-btn ${activeView === 'examples' ? 'is-active' : ''}`}
          onClick={() => onNavigate(activeView === 'examples' ? 'tester' : 'examples')}
          aria-current={activeView === 'examples' ? 'page' : undefined}
        >
          <Icon name="folder" size={15} />
          <span>Examples</span>
        </button>

        <button
          type="button"
          className={`rf-pill-btn ${activeView === 'cheatsheet' ? 'is-active' : ''}`}
          onClick={() => onNavigate(activeView === 'cheatsheet' ? 'tester' : 'cheatsheet')}
          aria-current={activeView === 'cheatsheet' ? 'page' : undefined}
        >
          <Icon name="code" size={15} />
          <span>Cheat Sheet</span>
        </button>

        <button
          type="button"
          role="switch"
          aria-checked={isDark}
          aria-label={`Switch to ${isDark ? 'Light' : 'Dark'} Mode`}
          data-testid="theme-toggle"
          className={`rf-theme-switch ${isDark ? 'is-dark' : 'is-light'}`}
          onClick={onToggleTheme}
          title={`Current theme: ${isDark ? 'Dark' : 'Light'} Mode. Click to switch.`}
        >
          <span className={`rf-theme-icon sun ${!isDark ? 'active' : ''}`}>
            <Icon name="sun" size={14} />
          </span>
          <span className={`rf-theme-icon moon ${isDark ? 'active' : ''}`}>
            <Icon name="moon" size={14} />
          </span>
        </button>

        <button
          type="button"
          className={`rf-pill-btn ${activeView === 'about' ? 'is-active' : ''}`}
          onClick={() => onNavigate(activeView === 'about' ? 'tester' : 'about')}
          aria-current={activeView === 'about' ? 'page' : undefined}
        >
          <Icon name="info" size={15} />
          <span>About</span>
        </button>
      </div>
    </header>
  );
}
