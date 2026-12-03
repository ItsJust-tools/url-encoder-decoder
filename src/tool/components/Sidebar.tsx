'use client';

import React from 'react';
import { PRESETS, type ToolState } from '../types';

interface SidebarProps {
  state: ToolState;
  onChange: (next: ToolState) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ state, onChange }) => {
  return (
    <div className="h-full space-y-6 overflow-y-auto p-4 text-sm" data-testid="url-sidebar">
      <div>
        <h3 className="mb-2 font-medium text-gray-900 dark:text-gray-100">Sample presets</h3>
        <ul className="space-y-1" data-testid="sidebar-presets">
          {PRESETS.map((p) => (
            <li key={p.label}>
              <button
                type="button"
                onClick={() => onChange({ ...state, inputText: p.text })}
                data-testid={`preset-${p.label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`}
                className="min-h-[44px] w-full rounded px-2 py-2 text-left text-xs text-gray-700 hover:bg-gray-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 dark:text-gray-300 dark:hover:bg-gray-800"
              >
                {p.label}
              </button>
            </li>
          ))}
        </ul>
      </div>

      <div>
        <h3 className="mb-2 font-medium text-gray-900 dark:text-gray-100">Conversion history</h3>
        {state.history.length === 0 ? (
          <p
            className="text-xs text-gray-600 dark:text-gray-300"
            data-testid="sidebar-history-empty"
          >
            No conversions saved yet. Use “Save to history” on the canvas.
          </p>
        ) : (
          <ul className="space-y-1" data-testid="sidebar-history">
            {state.history.map((entry) => (
              <li key={entry.createdAt}>
                <button
                  type="button"
                  onClick={() =>
                    onChange({
                      ...state,
                      history: state.history.filter((h) => h.createdAt !== entry.createdAt),
                    })
                  }
                  className="min-h-[44px] w-full rounded px-2 py-2 text-left text-xs text-gray-700 hover:bg-gray-100 hover:line-through focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 dark:text-gray-300 dark:hover:bg-gray-800"
                  title="Click to remove from history"
                >
                  {entry.text}
                  <span className="mt-0.5 block text-[10px] text-gray-500 dark:text-gray-400">
                    {new Date(entry.createdAt).toLocaleString()}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div>
        <h3 className="mb-2 font-medium text-gray-900 dark:text-gray-100">Keyboard shortcuts</h3>
        <ul
          className="space-y-1 text-xs text-gray-600 dark:text-gray-300"
          data-testid="sidebar-shortcuts"
        >
          <li>
            <kbd>E</kbd> — Encode mode
          </li>
          <li>
            <kbd>D</kbd> — Decode mode
          </li>
          <li>
            <kbd>U</kbd> — Undo
          </li>
          <li>
            <kbd>R</kbd> — Redo
          </li>
          <li>
            <kbd>C</kbd> — Copy result
          </li>
        </ul>
      </div>

      <div>
        <h3 className="mb-2 font-medium text-gray-900 dark:text-gray-100">Privacy</h3>
        <p className="text-xs text-gray-600 dark:text-gray-300">
          100% client-side — your text never leaves the browser. Use the toolbar share button to
          create a URL with the current input, or import/export a .itsjust.json file.
        </p>
      </div>
    </div>
  );
};
