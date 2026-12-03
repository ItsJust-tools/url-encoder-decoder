import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import type { ReactNode } from 'react';
import ToolClient from '@/app/tool-client';
import ToolClientWrapper from '@/app/tool-client-wrapper';
import { Toolbar } from '@/tool/components/Toolbar';
import { DEFAULT_STATE } from '@/tool/types';
import type { ToolState } from '@/tool/types';

vi.mock('next/link', () => ({
  default: ({ href, children, ...props }: { href: string; children: ReactNode }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

vi.mock('next/dynamic', () => ({
  default: () => () => <div data-testid="dynamic-tool-client">dynamic-tool-client</div>,
}));

const mockSetData = vi.fn();
const mockToast = vi.fn();
const mockHandleExport = vi.fn();
const mockImport = vi.fn();

const defaultToolState: ToolState = {
  inputText: 'a b?c=d',
  mode: 'encode',
  encodeAsComponent: false,
  history: [],
};

vi.mock('@itsjust/core', () => ({
  ToolShell: ({ toolbar, sidebar, canvas, statusBar }: Record<string, unknown>) => (
    <div>
      <div>{toolbar as ReactNode}</div>
      <div>{sidebar as ReactNode}</div>
      <div>{canvas as ReactNode}</div>
      <div>{statusBar as ReactNode}</div>
    </div>
  ),
  ImportExport: ({ onShare }: { onShare?: () => void }) => (
    <button type="button" onClick={onShare}>
      trigger-share
    </button>
  ),
  useTool: () => ({
    state: {
      data: defaultToolState,
      setData: mockSetData,
      isDirty: false,
      lastSaved: 'just now',
      canUndo: true,
      canRedo: true,
      undo: vi.fn(),
      redo: vi.fn(),
    },
    toast: mockToast,
    supportedFormats: ['json'],
    handleExport: mockHandleExport,
    importFromFile: mockImport,
    isImporting: false,
    isExporting: false,
    toolbarActions: { canUndo: true, canRedo: true, onUndo: vi.fn(), onRedo: vi.fn() },
  }),
}));

vi.mock('@/tool', () => {
  const actual = vi.importActual<typeof import('@/tool')>('@/tool');
  return {
    ...actual,
    toolConfig: {
      id: 'url-encoder-decoder',
      name: 'Url Encoder Decoder',
      version: '1.0.0',
      features: { sidebar: true },
      theme: { brand: 'Url Encoder Decoder' },
    },
    templateBaseVersion: '1.0.0',
    Canvas: ({ state, onCopyResult }: { state: ToolState; onCopyResult?: () => void }) => (
      <div>
        <span data-testid="canvas-mode">{state.mode}</span>
        <button type="button" onClick={onCopyResult} data-testid="canvas-copy">
          copy
        </button>
      </div>
    ),
    Toolbar: () => <div>toolbar</div>,
    Sidebar: () => <div>sidebar</div>,
    convert: (s: Pick<ToolState, 'inputText' | 'mode' | 'encodeAsComponent'>) =>
      s.mode === 'encode'
        ? { success: true, output: encodeURIComponent(s.inputText), error: null }
        : { success: true, output: decodeURIComponent(s.inputText), error: null },
  };
});

vi.mock('@/tool/tool-definition', () => ({
  urlEncoderDecoderTool: {
    serialize: (state: unknown) => JSON.stringify(state),
    deserialize: () => ({ success: true, data: defaultToolState }),
  },
}));

function pressKey(key: string, target?: HTMLElement) {
  const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
  (target ?? document.body).dispatchEvent(event);
  return event;
}

describe('app client', () => {
  beforeEach(() => {
    mockSetData.mockReset();
    mockToast.mockReset();
    Object.defineProperty(navigator, 'clipboard', {
      writable: true,
      value: { writeText: vi.fn().mockResolvedValue(undefined) },
    });
    Object.defineProperty(navigator, 'share', {
      writable: true,
      value: vi.fn().mockRejectedValue(new DOMException('aborted', 'AbortError')),
    });
    window.history.replaceState(null, '', 'http://localhost:3000/');
  });

  afterEach(() => {
    cleanup();
  });

  it('renders dynamic tool client wrapper', () => {
    render(<ToolClientWrapper />);
    expect(screen.getByTestId('dynamic-tool-client')).toBeInTheDocument();
  });

  it('renders shell content with status summary', () => {
    render(<ToolClient />);
    expect(screen.getByText('toolbar')).toBeInTheDocument();
    expect(screen.getByText('sidebar')).toBeInTheDocument();
    expect(screen.getByTestId('canvas-mode')).toHaveTextContent('encode');
    expect(screen.getByTestId('status-summary')).toHaveTextContent('Encoded: 7 → 13 chars');
  });

  it('handles share flow in tool client', async () => {
    render(<ToolClient />);
    fireEvent.click(screen.getByText('trigger-share'));
    await vi.waitFor(() =>
      expect(mockToast).toHaveBeenCalledWith('Share URL copied to clipboard', 'success')
    );
    const params = new URLSearchParams(window.location.search);
    expect(params.get('state')).toBeTruthy();
    expect(params.get('tool')).toBe('url-encoder-decoder');
  });

  it('loads state from a valid shared URL', async () => {
    const { compressToEncodedURIComponent } = await import('lz-string');
    window.history.replaceState(
      null,
      '',
      `http://localhost:3000/?state=${compressToEncodedURIComponent(
        JSON.stringify({
          mode: 'decode',
          inputText: 'x%20y',
          encodeAsComponent: false,
          history: [],
        })
      )}`
    );
    render(<ToolClient />);
    await vi.waitFor(() =>
      expect(mockToast).toHaveBeenCalledWith('Loaded state from shared URL', 'success')
    );
    expect(mockSetData).toHaveBeenCalled();
  });

  it('toasts an error for a corrupted shared URL', async () => {
    window.history.replaceState(null, '', 'http://localhost:3000/?state=!!');
    render(<ToolClient />);
    await vi.waitFor(() => expect(mockToast).toHaveBeenCalledWith('Invalid shared URL', 'error'));
  });

  it('copies the encoded result via the canvas copy button', async () => {
    render(<ToolClient />);
    fireEvent.click(screen.getByTestId('canvas-copy'));
    await vi.waitFor(() =>
      expect(navigator.clipboard.writeText).toHaveBeenCalledWith('a%20b%3Fc%3Dd')
    );
    expect(mockToast).toHaveBeenCalledWith('Result copied to clipboard', 'success');
  });
});

describe('Toolbar keyboard shortcuts (real keydown handlers)', () => {
  const collectSetData = () => {
    const calls: ToolState[] = [];
    return { calls, onChange: (next: ToolState) => calls.push(next) };
  };

  beforeEach(() => {
    cleanup();
  });

  it('E/D switch between encode and decode modes', () => {
    const { calls, onChange } = collectSetData();
    const { unmount } = render(
      <Toolbar state={{ ...DEFAULT_STATE }} onChange={onChange} onCopyResult={() => {}} />
    );
    expect(pressKey('d')).toBeInstanceOf(KeyboardEvent);
    expect(calls.at(-1)?.mode).toBe('decode');
    expect(pressKey('e')).toBeInstanceOf(KeyboardEvent);
    expect(calls.at(-1)?.mode).toBe('encode');
    unmount();
  });

  it('U/R trigger undo and redo when available', () => {
    const onUndo = vi.fn();
    const onRedo = vi.fn();
    const { unmount } = render(
      <Toolbar
        state={{ ...DEFAULT_STATE }}
        onChange={() => {}}
        onUndo={onUndo}
        onRedo={onRedo}
        canUndo
        canRedo
      />
    );
    pressKey('u');
    pressKey('r');
    expect(onUndo).toHaveBeenCalledTimes(1);
    expect(onRedo).toHaveBeenCalledTimes(1);
    unmount();
  });

  it('U/R are no-ops when undo/redo are unavailable', () => {
    const onUndo = vi.fn();
    const onRedo = vi.fn();
    const { unmount } = render(
      <Toolbar
        state={{ ...DEFAULT_STATE }}
        onChange={() => {}}
        onUndo={onUndo}
        onRedo={onRedo}
        canUndo={false}
        canRedo={false}
      />
    );
    pressKey('u');
    pressKey('r');
    expect(onUndo).not.toHaveBeenCalled();
    expect(onRedo).not.toHaveBeenCalled();
    unmount();
  });

  it('C copies the result', () => {
    const onCopyResult = vi.fn();
    const { unmount } = render(
      <Toolbar
        state={{ ...DEFAULT_STATE, inputText: 'x y' }}
        onChange={() => {}}
        onCopyResult={onCopyResult}
      />
    );
    pressKey('c');
    expect(onCopyResult).toHaveBeenCalledTimes(1);
    unmount();
  });

  it('ignores shortcuts while typing in form fields', () => {
    const { calls, onChange } = collectSetData();
    const { unmount } = render(
      <Toolbar state={{ ...DEFAULT_STATE }} onChange={onChange} onCopyResult={() => {}} />
    );
    const input = document.createElement('input');
    document.body.appendChild(input);
    input.focus();
    expect(pressKey('d', input)).toBeInstanceOf(KeyboardEvent);
    expect(calls).toHaveLength(0);
    input.remove();
    unmount();
  });

  it('ignores shortcuts with modifier keys (Ctrl+D etc.)', () => {
    const { calls, onChange } = collectSetData();
    const { unmount } = render(
      <Toolbar state={{ ...DEFAULT_STATE }} onChange={onChange} onCopyResult={() => {}} />
    );
    const event = new KeyboardEvent('keydown', {
      key: 'd',
      ctrlKey: true,
      bubbles: true,
      cancelable: true,
    });
    document.body.dispatchEvent(event);
    expect(calls).toHaveLength(0);
    unmount();
  });

  it('clear button resets input and history', () => {
    const { calls, onChange } = collectSetData();
    const { unmount } = render(
      <Toolbar
        state={{
          ...DEFAULT_STATE,
          inputText: 'x',
          history: [{ text: 'h', createdAt: '2026-12-03T00:00:00.000Z' }],
        }}
        onChange={onChange}
      />
    );
    fireEvent.click(screen.getByTestId('toolbar-clear'));
    expect(calls.at(-1)?.inputText).toBe('');
    expect(calls.at(-1)?.history).toEqual([]);
    unmount();
  });
});
