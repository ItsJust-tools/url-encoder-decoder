'use client';

import React from 'react';
import { convert, PRESETS, type ToolState } from '../types';

interface ToolbarProps {
  state: ToolState;
  onChange: (next: ToolState) => void;
  onUndo?: () => void;
  onRedo?: () => void;
  canUndo?: boolean;
  canRedo?: boolean;
  onCopyResult?: () => void;
}

const btnClass =
  'inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded-md bg-gray-100 px-3 py-2 text-xs font-medium text-gray-700 hover:bg-gray-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700';

export const Toolbar: React.FC<ToolbarProps> = ({
  state,
  onChange,
  onUndo,
  onRedo,
  canUndo,
  canRedo,
  onCopyResult,
}) => {
  const update = React.useCallback(
    (patch: Partial<ToolState>) => onChange({ ...state, ...patch }),
    [state, onChange]
  );

  // Real keyboard shortcuts: E encode, D decode, U undo, R redo, C copy.
  // Ignored while typing in form fields so normal editing is unaffected.
  React.useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (target) {
        const tag = target.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable)
          return;
      }
      switch (event.key.toLowerCase()) {
        case 'e':
          event.preventDefault();
          update({ mode: 'encode' });
          break;
        case 'd':
          event.preventDefault();
          update({ mode: 'decode' });
          break;
        case 'u':
          if (canUndo && onUndo) {
            event.preventDefault();
            onUndo();
          }
          break;
        case 'r':
          if (canRedo && onRedo) {
            event.preventDefault();
            onRedo();
          }
          break;
        case 'c':
          if (onCopyResult) {
            event.preventDefault();
            onCopyResult();
          }
          break;
        default:
          break;
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [update, canUndo, canRedo, onUndo, onRedo, onCopyResult]);

  const canSwap = convert(state).success;

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 bg-white p-3 dark:border-gray-800 dark:bg-gray-900">
      <div
        className="flex flex-wrap items-center gap-2"
        role="group"
        aria-label="URL tool controls"
      >
        <button
          type="button"
          onClick={() => update({ mode: 'encode' })}
          aria-pressed={state.mode === 'encode'}
          data-testid="toolbar-encode"
          className={`${btnClass} ${state.mode === 'encode' ? 'bg-sky-700 text-white hover:bg-sky-800 dark:bg-sky-700 dark:text-white' : ''}`}
          title="Encode (E)"
        >
          Encode <kbd className="text-[10px] ">E</kbd>
        </button>
        <button
          type="button"
          onClick={() => update({ mode: 'decode' })}
          aria-pressed={state.mode === 'decode'}
          data-testid="toolbar-decode"
          className={`${btnClass} ${state.mode === 'decode' ? 'bg-sky-700 text-white hover:bg-sky-800 dark:bg-sky-700 dark:text-white' : ''}`}
          title="Decode (D)"
        >
          Decode <kbd className="text-[10px] ">D</kbd>
        </button>
        <label className="inline-flex items-center gap-2 text-xs text-gray-700 dark:text-gray-300">
          <span className="sr-only">Load sample preset</span>
          <select
            value=""
            onChange={(e) => {
              const preset = PRESETS.find((p) => p.text === e.target.value);
              if (preset) update({ inputText: preset.text });
            }}
            data-testid="toolbar-preset"
            aria-label="Load sample preset"
            className="min-h-[44px] rounded-md border border-gray-300 bg-white px-3 py-2 text-xs text-gray-900 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
          >
            <option value="">Samples…</option>
            {PRESETS.map((p) => (
              <option key={p.label} value={p.text}>
                {p.label}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div
        className="flex flex-wrap items-center gap-2"
        role="group"
        aria-label="Edit and clipboard actions"
      >
        <button
          type="button"
          onClick={onUndo}
          disabled={!canUndo}
          data-testid="toolbar-undo"
          className={`${btnClass} disabled:cursor-not-allowed disabled:opacity-50`}
          aria-label="Undo"
          title="Undo (U)"
        >
          Undo <kbd className="text-[10px] ">U</kbd>
        </button>
        <button
          type="button"
          onClick={onRedo}
          disabled={!canRedo}
          data-testid="toolbar-redo"
          className={`${btnClass} disabled:cursor-not-allowed disabled:opacity-50`}
          aria-label="Redo"
          title="Redo (R)"
        >
          Redo <kbd className="text-[10px] ">R</kbd>
        </button>
        <button
          type="button"
          onClick={() => update({ inputText: '', history: [] })}
          data-testid="toolbar-clear"
          className={btnClass}
          aria-label="Clear input and history"
          title="Clear"
        >
          Clear
        </button>
        {canSwap ? (
          <button
            type="button"
            onClick={() => {
              const result = convert(state);
              onChange({
                ...state,
                inputText: result.output,
                mode: state.mode === 'encode' ? 'decode' : 'encode',
              });
            }}
            data-testid="toolbar-swap"
            className={btnClass}
            aria-label="Swap input and output"
            title="Swap input ↔ output"
          >
            Swap
          </button>
        ) : null}
        {onCopyResult ? (
          <button
            type="button"
            onClick={onCopyResult}
            data-testid="toolbar-copy-result"
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded-md bg-sky-500 px-4 py-2 text-xs font-medium text-white hover:bg-sky-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
            aria-label="Copy result to clipboard"
            title="Copy result (C)"
          >
            Copy result <kbd className="text-[10px] ">C</kbd>
          </button>
        ) : null}
      </div>
    </div>
  );
};
