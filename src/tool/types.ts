/** Encode direction for the tool. */
export type Mode = 'encode' | 'decode';

/** Encoded entry stored in the history of conversions. */
export interface HistoryEntry {
  /** Short human readable description of the conversion. */
  text: string;
  /** ISO timestamp when the entry was saved. */
  createdAt: string;
}

/** Full tool state for the URL Encoder Decoder. */
export interface ToolState {
  /** Text to encode or decode. */
  inputText: string;
  /** Active direction: encode or decode. */
  mode: Mode;
  /** Encode full URLs with encodeURI (keeps :/?&=#) instead of encodeURIComponent. */
  encodeAsComponent: boolean;
  /** Recent conversion history, newest first. */
  history: HistoryEntry[];
}

export const DEFAULT_STATE: ToolState = {
  inputText: 'https://example.com/search?q=hello world&lang=en-US&tag=100%25+discount',
  mode: 'encode',
  encodeAsComponent: false,
  history: [],
};

/** Maximum number of history entries kept. */
export const MAX_HISTORY = 20;

/** Sample presets offered in the toolbar and sidebar. */
export const PRESETS: { label: string; text: string }[] = [
  {
    label: 'Example URL with query',
    text: 'https://example.com/search?q=hello world&lang=en-US&tag=100%25+discount',
  },
  {
    label: 'Encoded query string',
    text: 'q=hello%20world&lang=en-US&tag=100%2525+discount',
  },
  {
    label: 'Unicode text (Emoji & Umlaut)',
    text: 'Grüße aus Zürich — 🥁 ¡Hola! 100% pure',
  },
  {
    label: 'Path with special characters',
    text: '/docs/getting started?version=2.0&lang=de',
  },
];

export interface ConversionResult {
  /** True when the conversion succeeded. */
  success: boolean;
  /** Converted text (empty string when the input is empty). */
  output: string;
  /** Human readable error when decoding fails (e.g. malformed % sequence). */
  error: string | null;
}

/** Encode text depending on the selected mode. */
export function convert(
  state: Pick<ToolState, 'inputText' | 'mode' | 'encodeAsComponent'>
): ConversionResult {
  const { inputText, mode, encodeAsComponent } = state;
  if (mode === 'encode') {
    const output = encodeAsComponent ? encodeURI(inputText) : encodeURIComponent(inputText);
    return { success: true, output, error: null };
  }
  try {
    const output = decodeURIComponent(inputText);
    return { success: true, output, error: null };
  } catch {
    return {
      success: false,
      output: '',
      error: 'Invalid percent-encoding: the input contains an incomplete % sequence.',
    };
  }
}

/** True when a value has the shape of a ToolState (light check for guards). */
export function isState(value: unknown): value is ToolState {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as Partial<ToolState>;
  return typeof v.inputText === 'string' && typeof v.mode === 'string';
}
