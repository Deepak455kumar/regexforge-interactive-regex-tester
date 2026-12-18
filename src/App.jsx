import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Header } from './components/Header.jsx';
import { Sidebar } from './components/Sidebar.jsx';
import { TesterWorkspace } from './components/TesterWorkspace.jsx';
import { ExplanationPanel } from './components/ExplanationPanel.jsx';
import {
  AboutView,
  CheatSheetView,
  ExamplesView,
  PatternLibraryView,
} from './components/SecondaryViews.jsx';
import { PATTERN_LIBRARY, INTERACTIVE_EXAMPLES } from './data/patternLibrary.js';
import { LIVE_DEBOUNCE_MS } from './engine/constants.js';
import {
  deduplicateCanonicalFlags,
  formatMatchesForClipboard,
  toggleRegexFlag,
} from './engine/regexEngine.js';
import { explainRegexPattern } from './engine/patternExplainer.js';
import { RegexWorkerController } from './engine/workerController.js';

const THEME_STORAGE_KEY = 'regexforge-theme';

const DEFAULT_PRESET = PATTERN_LIBRARY[0]; // Email Address preset

const SYNTHETIC_FALLBACK_SAMPLE =
  'Order INV-1024 placed on 2026-12-18 by support@regexforge.dev (+1 555-019-2834).\nGateway 192.0.2.14 processed INV-2048-EU for admin@example.com in 14.5ms.';

function getInitialTheme() {
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'dark' || saved === 'light') {
      return saved;
    }
  } catch {
    // Ignore storage restriction errors
  }
  return 'light';
}

export default function App() {
  const [theme, setTheme] = useState(getInitialTheme);
  const [activeView, setActiveView] = useState('tester');

  const [pattern, setPattern] = useState(DEFAULT_PRESET.pattern);
  const [flags, setFlags] = useState(DEFAULT_PRESET.flags);
  const [text, setText] = useState(DEFAULT_PRESET.sampleText);

  const [result, setResult] = useState(null);
  const [isRunning, setIsRunning] = useState(false);
  const [isStale, setIsStale] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const controllerRef = useRef(null);
  const debounceTimerRef = useRef(null);
  const feedbackTimerRef = useRef(null);

  const showFeedback = useCallback((type, message) => {
    if (feedbackTimerRef.current) {
      clearTimeout(feedbackTimerRef.current);
    }
    setFeedback({ type, message });
    feedbackTimerRef.current = setTimeout(() => {
      setFeedback(null);
    }, 4000);
  }, []);

  // Persist ONLY theme preference; never store patterns or user text
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage restriction errors
    }
  }, [theme]);

  const executeNow = useCallback(async (nextPattern, nextFlags, nextText) => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }
    if (!controllerRef.current) {
      controllerRef.current = new RegexWorkerController();
    }

    setIsRunning(true);
    setIsStale(false);

    const response = await controllerRef.current.run({
      pattern: nextPattern,
      flags: nextFlags,
      text: nextText,
    });

    if (!response.stale && response.status !== 'cancelled') {
      setResult(response);
      setIsRunning(false);
      setIsStale(false);
    }
  }, []);

  // Initialize worker controller and run initial preset once on mount
  useEffect(() => {
    controllerRef.current = new RegexWorkerController();
    executeNow(DEFAULT_PRESET.pattern, DEFAULT_PRESET.flags, DEFAULT_PRESET.sampleText);

    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
      if (feedbackTimerRef.current) {
        clearTimeout(feedbackTimerRef.current);
      }
      if (controllerRef.current) {
        controllerRef.current.dispose();
        controllerRef.current = null;
      }
    };
  }, [executeNow]);

  const scheduleLiveExecution = useCallback(
    (nextPattern, nextFlags, nextText) => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
      if (controllerRef.current) {
        controllerRef.current.invalidatePending();
      }
      setIsStale(true);
      setIsRunning(false);

      debounceTimerRef.current = setTimeout(() => {
        executeNow(nextPattern, nextFlags, nextText);
      }, LIVE_DEBOUNCE_MS);
    },
    [executeNow]
  );

  const handlePatternChange = useCallback(
    (nextPattern) => {
      setPattern(nextPattern);
      scheduleLiveExecution(nextPattern, flags, text);
    },
    [flags, text, scheduleLiveExecution]
  );

  const handleToggleFlag = useCallback(
    (flagChar) => {
      const nextFlags = toggleRegexFlag(flags, flagChar);
      setFlags(nextFlags);
      executeNow(pattern, nextFlags, text);
    },
    [flags, pattern, text, executeNow]
  );

  const handleTextChange = useCallback(
    (nextText) => {
      setText(nextText);
      scheduleLiveExecution(pattern, flags, nextText);
    },
    [pattern, flags, scheduleLiveExecution]
  );

  const handleExplicitRun = useCallback(() => {
    executeNow(pattern, flags, text);
  }, [pattern, flags, text, executeNow]);

  const handleClear = useCallback(() => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }
    if (controllerRef.current) {
      controllerRef.current.invalidatePending();
    }
    setPattern('');
    setText('');
    setFeedback(null);
    setIsRunning(false);
    setIsStale(false);
    setResult({
      status: 'idle',
      isIncomplete: false,
      errorMessage: null,
      matches: [],
      totalMatchesFound: 0,
      isTruncated: false,
      captureGroupCount: 0,
      capturedValueCount: 0,
      groupDefinitions: [],
      executionTimeMs: 0,
      matchCoveragePercent: null,
      matchedCharCount: 0,
      textLength: 0,
    });
  }, []);

  const handleSelectPreset = useCallback(
    (preset) => {
      const cleanFlags = deduplicateCanonicalFlags(preset.flags);
      setPattern(preset.pattern);
      setFlags(cleanFlags);
      setText(preset.sampleText);
      setFeedback(null);
      setActiveView('tester');
      executeNow(preset.pattern, cleanFlags, preset.sampleText);
    },
    [executeNow]
  );

  const handleLoadSample = useCallback(() => {
    const matchedPreset =
      PATTERN_LIBRARY.find((p) => p.pattern === pattern) ||
      INTERACTIVE_EXAMPLES.find((ex) => ex.pattern === pattern);

    if (matchedPreset) {
      setText(matchedPreset.sampleText);
      executeNow(pattern, flags, matchedPreset.sampleText);
      showFeedback('success', 'Loaded synthetic sample text for current pattern.');
      return;
    }

    if (!pattern.trim()) {
      const cleanFlags = deduplicateCanonicalFlags(DEFAULT_PRESET.flags);
      setPattern(DEFAULT_PRESET.pattern);
      setFlags(cleanFlags);
      setText(DEFAULT_PRESET.sampleText);
      executeNow(DEFAULT_PRESET.pattern, cleanFlags, DEFAULT_PRESET.sampleText);
      showFeedback('success', 'Loaded default Email Address pattern and sample text.');
      return;
    }

    setText(SYNTHETIC_FALLBACK_SAMPLE);
    executeNow(pattern, flags, SYNTHETIC_FALLBACK_SAMPLE);
    showFeedback('success', 'Loaded synthetic developer sample text.');
  }, [pattern, flags, executeNow, showFeedback]);

  const handlePaste = useCallback(async () => {
    if (!navigator.clipboard || typeof navigator.clipboard.readText !== 'function') {
      showFeedback(
        'error',
        'Clipboard API is unavailable in this browser context. Focus Test Text and press Ctrl+V to paste.'
      );
      return;
    }
    try {
      const clipText = await navigator.clipboard.readText();
      setText(clipText);
      executeNow(pattern, flags, clipText);
      showFeedback('success', `Pasted ${clipText.length.toLocaleString()} characters from clipboard.`);
    } catch {
      showFeedback(
        'error',
        'Clipboard read permission was denied. Click inside Test Text and press Ctrl+V (or Cmd+V) directly.'
      );
    }
  }, [pattern, flags, executeNow, showFeedback]);

  const handleCopyPattern = useCallback(async () => {
    if (!pattern) return;
    if (!navigator.clipboard || typeof navigator.clipboard.writeText !== 'function') {
      showFeedback('error', 'Clipboard write API is unavailable in this browser context.');
      return;
    }
    try {
      await navigator.clipboard.writeText(pattern);
      showFeedback('success', 'Copied regular expression pattern to clipboard.');
    } catch {
      showFeedback('error', 'Failed to copy pattern — clipboard permission denied.');
    }
  }, [pattern, showFeedback]);

  const handleCopyMatches = useCallback(async () => {
    const matches = result?.matches || [];
    if (matches.length === 0) return;

    if (!navigator.clipboard || typeof navigator.clipboard.writeText !== 'function') {
      showFeedback('error', 'Clipboard write API is unavailable in this browser context.');
      return;
    }

    const formatted = formatMatchesForClipboard(matches);
    try {
      await navigator.clipboard.writeText(formatted);
      showFeedback(
        'success',
        `Copied ${matches.length} ${matches.length === 1 ? 'match' : 'matches'} to clipboard.`
      );
    } catch {
      showFeedback('error', 'Failed to copy matches — clipboard permission denied.');
    }
  }, [result, showFeedback]);

  const handleInsertCheatToken = useCallback(
    (rawToken) => {
      const snippet =
        rawToken === '(...)'
          ? '()'
          : rawToken === '(?:...)'
          ? '(?:)'
          : rawToken === '{n}'
          ? '{2}'
          : rawToken === '{n,m}'
          ? '{2,4}'
          : rawToken;
      const nextPattern = `${pattern}${snippet}`;
      setPattern(nextPattern);
      setActiveView('tester');
      executeNow(nextPattern, flags, text);
      showFeedback('success', `Inserted token ${snippet} into pattern.`);
    },
    [pattern, flags, text, executeNow, showFeedback]
  );

  const handleToggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const explanation = useMemo(
    () =>
      explainRegexPattern({
        pattern,
        flags,
        isInvalid: result?.status === 'invalid_regex',
        errorMessage: result?.errorMessage,
      }),
    [pattern, flags, result?.status, result?.errorMessage]
  );

  return (
    <div className="rf-app-shell">
      {/* Ambient background aurora shapes */}
      <div className="rf-ambient-canvas" aria-hidden="true">
        <div className="rf-orb rf-orb-1" />
        <div className="rf-orb rf-orb-2" />
        <div className="rf-orb rf-orb-3" />
      </div>

      <div className="rf-container">
        <Header
          activeView={activeView}
          onNavigate={setActiveView}
          theme={theme}
          onToggleTheme={handleToggleTheme}
        />

        <main className="rf-main-grid">
          <Sidebar
            activeView={activeView}
            onNavigate={setActiveView}
            currentPattern={pattern}
            onSelectPreset={handleSelectPreset}
          />

          {activeView === 'tester' && (
            <TesterWorkspace
              pattern={pattern}
              flags={flags}
              text={text}
              result={result}
              isRunning={isRunning}
              isStale={isStale}
              feedback={feedback}
              onPatternChange={handlePatternChange}
              onToggleFlag={handleToggleFlag}
              onTextChange={handleTextChange}
              onRun={handleExplicitRun}
              onClear={handleClear}
              onLoadSample={handleLoadSample}
              onPaste={handlePaste}
              onCopyPattern={handleCopyPattern}
              onCopyMatches={handleCopyMatches}
            />
          )}

          {activeView === 'library' && (
            <PatternLibraryView
              onSelectPreset={handleSelectPreset}
              onBack={() => setActiveView('tester')}
            />
          )}

          {activeView === 'cheatsheet' && (
            <CheatSheetView
              onInsertToken={handleInsertCheatToken}
              onBack={() => setActiveView('tester')}
            />
          )}

          {activeView === 'examples' && (
            <ExamplesView
              onLoadExample={handleSelectPreset}
              onBack={() => setActiveView('tester')}
            />
          )}

          {activeView === 'about' && <AboutView onBack={() => setActiveView('tester')} />}

          <ExplanationPanel pattern={pattern} explanation={explanation} />
        </main>
      </div>
    </div>
  );
}
