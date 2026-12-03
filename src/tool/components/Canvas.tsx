'use client';

import React from 'react';
import { convert, PRESETS, type ToolState } from '../types';

interface CanvasProps {
  state: ToolState;
  onChange?: (state: ToolState) => void;
  onSaveHistory?: (text: string) => void;
  /** Copy the current output; the owner is expected to show toast feedback. */
  onCopyResult?: () => void;
}

const fieldClass =
  'w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100';
const iconBtnClass =
  'inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-2 rounded-md bg-gray-100 px-3 py-2 text-xs font-medium text-gray-700 hover:bg-gray-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700';
const primaryBtnClass =
  'inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-2 rounded-md bg-sky-500 px-4 py-2 text-xs font-medium text-white hover:bg-sky-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-1 dark:focus-visible:ring-offset-gray-900';

export const Canvas: React.FC<CanvasProps> = ({ state, onChange, onSaveHistory, onCopyResult }) => {
  const update = React.useCallback(
    (patch: Partial<ToolState>) => onChange?.({ ...state, ...patch }),
    [state, onChange]
  );

  const result = React.useMemo(
    () =>
      convert({
        inputText: state.inputText,
        mode: state.mode,
        encodeAsComponent: state.encodeAsComponent,
      }),
    [state.inputText, state.mode, state.encodeAsComponent]
  );
  const output = result.output;

  const handleSaveHistory = React.useCallback(() => {
    if (!result.success) return;
    onSaveHistory?.(
      `${state.mode === 'encode' ? 'Encoded' : 'Decoded'} ${state.inputText.length} chars → ${output.length} chars`
    );
  }, [onSaveHistory, result.success, state.mode, state.inputText.length, output.length]);

  const handleSwap = React.useCallback(() => {
    if (!result.success) return;
    update({ inputText: output, mode: state.mode === 'encode' ? 'decode' : 'encode' });
  }, [result.success, output, state.mode, update]);

  return (
    <div className="flex h-full w-full flex-col gap-4 p-4" data-testid="url-canvas">
      {/* Mode toggle */}
      <div className="flex flex-wrap items-center gap-3">
        <div
          role="tablist"
          aria-label="Conversion direction"
          className="inline-flex rounded-md border border-gray-300 bg-gray-100 p-1 dark:border-gray-700 dark:bg-gray-800"
          data-testid="mode-tabs"
        >
          {(['encode', 'decode'] as const).map((m) => (
            <button
              key={m}
              type="button"
              role="tab"
              aria-selected={state.mode === m}
              onClick={() => update({ mode: m })}
              data-testid={`mode-tab-${m}`}
              className={`min-h-[44px] min-w-[44px] rounded px-4 py-2 text-sm font-medium capitalize focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
                state.mode === m
                  ? 'bg-white text-gray-900 shadow dark:bg-gray-900 dark:text-gray-100'
                  : 'text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-100'
              }`}
            >
              {m}
            </button>
          ))}
        </div>
        <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
          <input
            type="checkbox"
            className="h-9 w-9 cursor-pointer accent-sky-600"
            checked={state.encodeAsComponent}
            disabled={state.mode === 'decode'}
            onChange={(e) => update({ encodeAsComponent: e.target.checked })}
            data-testid="toggle-component"
            aria-label="Encode as URL component"
          />
          <span>
            Encode as URL component{' '}
            <span className="text-xs text-gray-500 dark:text-gray-400">(encodeURIComponent)</span>
          </span>
        </label>
      </div>

      {/* Presets + actions */}
      <div className="flex flex-wrap items-center gap-2">
        <label className="inline-flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
          <span className="sr-only">Load sample preset</span>
          <select
            value=""
            onChange={(e) => {
              const preset = PRESETS.find((p) => p.text === e.target.value);
              if (preset) update({ inputText: preset.text });
            }}
            data-testid="preset-select"
            aria-label="Load sample preset"
            className="min-h-[44px] rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
          >
            <option value="">Load a sample…</option>
            {PRESETS.map((p) => (
              <option key={p.label} value={p.text}>
                {p.label}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          onClick={() => update({ inputText: '' })}
          data-testid="btn-clear"
          className={iconBtnClass}
          aria-label="Clear input"
        >
          Clear
        </button>
        <button
          type="button"
          onClick={handleSaveHistory}
          disabled={!result.success}
          data-testid="btn-save-history"
          className={`${iconBtnClass} disabled:cursor-not-allowed disabled:opacity-50`}
          aria-label="Save result to history"
        >
          Save to history
        </button>
      </div>

      {/* Input */}
      <div className="flex flex-1 flex-col gap-4 lg:flex-row">
        <div className="flex min-w-0 flex-1 flex-col">
          <div className="mb-1 flex items-center justify-between text-xs font-medium text-gray-700 dark:text-gray-300">
            <label htmlFor="input-text" className="capitalize">
              {state.mode} input
            </label>
            <span data-testid="input-count" className="text-gray-500 dark:text-gray-400">
              {state.inputText.length} chars
            </span>
          </div>
          <textarea
            id="input-text"
            value={state.inputText}
            onChange={(e) => update({ inputText: e.target.value })}
            spellCheck={false}
            data-testid="input-text"
            aria-label={`${state.mode} input`}
            placeholder="Paste a URL or query string here"
            className={`${fieldClass} min-h-[160px] flex-1 resize-y font-mono leading-relaxed`}
          />
        </div>
        <div className="flex min-w-0 flex-1 flex-col">
          <div className="mb-1 flex items-center justify-between text-xs font-medium text-gray-700 dark:text-gray-300">
            <span className="capitalize">
              {state.mode === 'encode' ? 'Encoded' : 'Decoded'} output
            </span>
            <span data-testid="output-count" className="text-gray-500 dark:text-gray-400">
              {result.success ? `${output.length} chars` : '—'}
            </span>
          </div>
          <textarea
            readOnly
            value={output}
            data-testid="output-text"
            aria-label={`${state.mode === 'encode' ? 'Encoded' : 'Decoded'} output`}
            placeholder="Result appears here as you type"
            className={`${fieldClass} min-h-[160px] flex-1 resize-y bg-gray-50 font-mono leading-relaxed dark:bg-gray-900/40`}
          />
        </div>
      </div>

      {/* Error + result actions */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={onCopyResult}
          data-testid="btn-copy-result"
          className={primaryBtnClass}
          aria-label="Copy result to clipboard"
        >
          Copy result
        </button>
        <button
          type="button"
          onClick={handleSwap}
          disabled={!result.success}
          data-testid="btn-swap"
          className={`${iconBtnClass} disabled:cursor-not-allowed disabled:opacity-50`}
          aria-label="Use output as new input and flip direction"
        >
          Swap input ↔ output
        </button>
        {result.error ? (
          <p
            role="alert"
            data-testid="decode-error"
            className="text-sm font-medium text-red-600 dark:text-red-400"
          >
            {result.error}
          </p>
        ) : null}
      </div>
    </div>
  );
};
