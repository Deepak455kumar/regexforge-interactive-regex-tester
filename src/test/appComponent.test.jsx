import React from 'react';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import App from '../App.jsx';

describe('RegexForge React Application Integration', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('boots with Email preset, highlights 3 matches, and persists only theme preference', async () => {
    render(<App />);

    await waitFor(() => {
      expect(screen.getByTestId('stat-matches-value')).toHaveTextContent('3');
    });

    const highlights = screen.getAllByTestId('match-highlight');
    expect(highlights).toHaveLength(3);
    expect(highlights[0]).toHaveTextContent('support@regexforge.dev');

    // Toggle Dark Mode and ensure only theme is saved in localStorage
    const themeToggle = screen.getByTestId('theme-toggle');
    fireEvent.click(themeToggle);
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
    expect(window.localStorage.getItem('regexforge-theme')).toBe('dark');
    expect(Object.keys(window.localStorage)).toEqual(['regexforge-theme']);
  });

  it('handles Clear, Load Sample, and graceful Paste permission denial', async () => {
    Object.assign(navigator, {
      clipboard: {
        readText: vi.fn().mockRejectedValue(new Error('Permission denied')),
        writeText: vi.fn().mockResolvedValue(undefined),
      },
    });

    render(<App />);
    await waitFor(() => {
      expect(screen.getByTestId('stat-matches-value')).toHaveTextContent('3');
    });

    // Clear resets pattern, text, and match count
    fireEvent.click(screen.getByTestId('clear-button'));
    expect(screen.getByTestId('pattern-input')).toHaveValue('');
    expect(screen.getByTestId('test-text-input')).toHaveValue('');
    expect(screen.getByTestId('stat-matches-value')).toHaveTextContent('0');

    // Paste permission failure is reported honestly without mutating text
    fireEvent.click(screen.getByTestId('paste-button'));
    await waitFor(() => {
      expect(screen.getByTestId('action-feedback')).toHaveTextContent(/denied/i);
    });
    expect(screen.getByTestId('test-text-input')).toHaveValue('');

    // Load Sample restores working preset and matches
    fireEvent.click(screen.getByTestId('load-sample-button'));
    await waitFor(() => {
      expect(screen.getByTestId('stat-matches-value')).toHaveTextContent('3');
    });
  });

  it('executes immediately on Ctrl+Enter shortcut and updates capture groups table', async () => {
    render(<App />);

    const patternInput = screen.getByTestId('pattern-input');
    const textInput = screen.getByTestId('test-text-input');

    fireEvent.change(patternInput, { target: { value: '(\\w+)@(\\w+\\.\\w+)' } });
    fireEvent.change(textInput, { target: { value: 'user@example.com' } });
    fireEvent.keyDown(patternInput, { key: 'Enter', ctrlKey: true });

    await waitFor(() => {
      expect(screen.getByTestId('stat-matches-value')).toHaveTextContent('1');
      expect(screen.getByTestId('stat-groups-value')).toHaveTextContent('2');
    });

    expect(screen.getByTestId('match-groups-1')).toHaveTextContent('Group 1: user');
    expect(screen.getByTestId('match-groups-1')).toHaveTextContent('Group 2: example.com');
  });
});
