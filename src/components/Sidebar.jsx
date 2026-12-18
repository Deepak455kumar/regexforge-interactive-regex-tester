import React from 'react';
import { Icon } from './Icons.jsx';
import { POPULAR_PATTERNS } from '../data/patternLibrary.js';

const NAV_ITEMS = [
  { id: 'tester', label: 'Regex Tester', icon: 'play' },
  { id: 'library', label: 'Pattern Library', icon: 'layers' },
  { id: 'cheatsheet', label: 'Cheat Sheet', icon: 'code' },
  { id: 'examples', label: 'Examples', icon: 'folder' },
  { id: 'about', label: 'About', icon: 'info' },
];

export function Sidebar({ activeView, onNavigate, currentPattern, onSelectPreset }) {
  return (
    <aside className="rf-sidebar glass-card" aria-label="Workspace navigation and popular patterns">
      <nav className="rf-sidebar-nav" aria-label="Primary sections">
        {NAV_ITEMS.map((item) => {
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              className={`rf-nav-item ${isActive ? 'is-active' : ''}`}
              onClick={() => onNavigate(item.id)}
              aria-current={isActive ? 'page' : undefined}
              data-testid={`nav-${item.id}`}
            >
              <span className="rf-nav-icon">
                <Icon name={item.icon} size={15} />
              </span>
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="rf-sidebar-divider" role="separator" />

      <div className="rf-popular-section">
        <h2 className="rf-popular-heading">
          <span className="rf-zap-icon">
            <Icon name="zap" size={14} />
          </span>
          <span>Popular Patterns</span>
        </h2>

        <div className="rf-popular-list" role="list">
          {POPULAR_PATTERNS.map((preset) => {
            const isSelected = currentPattern === preset.pattern;
            return (
              <button
                key={preset.id}
                type="button"
                role="listitem"
                className={`rf-preset-item ${isSelected ? 'is-selected' : ''}`}
                onClick={() => onSelectPreset(preset)}
                data-testid={`popular-preset-${preset.id}`}
                title={`Load ${preset.name} pattern and synthetic sample text`}
              >
                <span className="rf-preset-icon">
                  <Icon name={preset.icon} size={15} />
                </span>
                <span className="rf-preset-label">{preset.shortName}</span>
              </button>
            );
          })}
        </div>

        <p className="rf-sidebar-disclaimer">
          Presets are illustrative matchers and not standalone semantic validators.
        </p>
      </div>
    </aside>
  );
}
