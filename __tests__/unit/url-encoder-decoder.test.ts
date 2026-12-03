import { describe, it, expect } from 'vitest';
import {
  convert,
  isState,
  PRESETS,
  DEFAULT_STATE,
  MAX_HISTORY,
  type ToolState,
} from '@/tool/types';
import {
  deserializeState,
  serializeState,
  withHistory,
  roundTrips,
  urlEncoderDecoderTool,
} from '@/tool/tool-definition';

const state = (patch: Partial<ToolState> = {}): ToolState => ({ ...DEFAULT_STATE, ...patch });

describe('convert (encode/decode accuracy and edge cases)', () => {
  it('encodes common URL characters with encodeURIComponent', () => {
    const r = convert({
      inputText: 'hello world?x=1&y=2#frag',
      mode: 'encode',
      encodeAsComponent: false,
    });
    expect(r.success).toBe(true);
    expect(r.output).toBe('hello%20world%3Fx%3D1%26y%3D2%23frag');
  });

  it('keeps reserved characters when encoding as URI component', () => {
    const r = convert({
      inputText: 'https://example.com/search?q=hello world&lang=en',
      mode: 'encode',
      encodeAsComponent: true,
    });
    expect(r.success).toBe(true);
    expect(r.output).toBe('https://example.com/search?q=hello%20world&lang=en');
  });

  it('decodes percent-encoded text', () => {
    const r = convert({
      inputText: 'hello%20world%3Fx%3D1%26y%3D2%23frag',
      mode: 'decode',
      encodeAsComponent: false,
    });
    expect(r.success).toBe(true);
    expect(r.output).toBe('hello world?x=1&y=2#frag');
  });

  it('decodes unicode and plus signs', () => {
    const r = convert({
      inputText: '%C3%BC%20%F0%9F%A5%81%20a+b',
      mode: 'decode',
      encodeAsComponent: false,
    });
    expect(r.success).toBe(true);
    expect(r.output).toBe('ü 🥁 a+b');
  });

  it('encodes and decodes round-trip for unicode input', () => {
    const original = 'Grüße aus Zürich — 🥁 ¡Hola! 100% pure';
    const encoded = convert({ inputText: original, mode: 'encode', encodeAsComponent: false });
    expect(encoded.success).toBe(true);
    const decoded = convert({
      inputText: encoded.output,
      mode: 'decode',
      encodeAsComponent: false,
    });
    expect(decoded.success).toBe(true);
    expect(decoded.output).toBe(original);
  });

  it('round-trips a full URL with query string using URI component', () => {
    const original = 'https://example.com/search?q=hello world&lang=en-US&tag=100%25 discount';
    const encoded = convert({ inputText: original, mode: 'encode', encodeAsComponent: true });
    const decoded = convert({
      inputText: encoded.output,
      mode: 'decode',
      encodeAsComponent: false,
    });
    expect(decoded.success).toBe(true);
    expect(decoded.output).toBe(original);
  });

  it('handles empty input in both directions', () => {
    expect(convert({ inputText: '', mode: 'encode', encodeAsComponent: false })).toEqual({
      success: true,
      output: '',
      error: null,
    });
    expect(convert({ inputText: '', mode: 'decode', encodeAsComponent: false })).toEqual({
      success: true,
      output: '',
      error: null,
    });
  });

  it('fails gracefully on malformed percent sequences', () => {
    const r = convert({ inputText: '100% zz', mode: 'decode', encodeAsComponent: false });
    expect(r.success).toBe(false);
    expect(r.output).toBe('');
    expect(r.error).toMatch(/invalid percent-encoding/i);
  });

  it('fails on lone percent at end of input', () => {
    const r = convert({ inputText: 'abc%', mode: 'decode', encodeAsComponent: false });
    expect(r.success).toBe(false);
    expect(r.error).toMatch(/invalid percent-encoding/i);
  });

  it('leaves safe text unchanged when decoding', () => {
    const r = convert({
      inputText: 'plain-text_123.-ok',
      mode: 'decode',
      encodeAsComponent: false,
    });
    expect(r.success).toBe(true);
    expect(r.output).toBe('plain-text_123.-ok');
  });

  it('handles multi-byte and astral-plane emojis on encode', () => {
    const r = convert({ inputText: '🎬', mode: 'encode', encodeAsComponent: false });
    expect(r.success).toBe(true);
    expect(r.output).toBe('%F0%9F%8E%AC');
  });
});

describe('isState', () => {
  it('accepts a valid state and rejects others', () => {
    expect(isState(state())).toBe(true);
    expect(isState({ inputText: 'x', mode: 'encode' })).toBe(true);
    expect(isState({})).toBe(false);
    expect(isState('nope')).toBe(false);
    expect(isState(null)).toBe(false);
    expect(isState([1, 2])).toBe(false);
  });
});

describe('presets', () => {
  it('provides non-empty, distinct sample presets', () => {
    expect(PRESETS.length).toBeGreaterThanOrEqual(4);
    const texts = PRESETS.map((p) => p.text);
    expect(new Set(texts).size).toBe(texts.length);
    for (const p of PRESETS) {
      expect(p.label.length).toBeGreaterThan(0);
      expect(p.text.length).toBeGreaterThan(0);
    }
  });
});

describe('serialize/deserialize state', () => {
  it('round-trips a full state', () => {
    const s = state({
      inputText: 'q=hello%20world',
      mode: 'decode',
      encodeAsComponent: true,
      history: [{ text: 'Encoded 12 chars → 20 chars', createdAt: '2026-12-03T12:00:00.000Z' }],
    });
    expect(roundTrips(s)).toBe(true);
    const restored = deserializeState(JSON.parse(serializeState(s)));
    expect(restored.success).toBe(true);
    if (restored.success) expect(restored.data).toEqual(s);
  });

  it('rejects non-object payloads', () => {
    expect(deserializeState('x')).toEqual({
      success: false,
      error: 'Invalid data format: expected URL encoder decoder state object',
    });
    expect(deserializeState(null).success).toBe(false);
    expect(deserializeState([1]).success).toBe(false);
  });

  it('repairs invalid mode and missing fields to defaults', () => {
    const restored = deserializeState({ mode: 'bogus', inputText: 'a b', history: 'nope' });
    expect(restored.success).toBe(true);
    if (restored.success) {
      expect(restored.data.mode).toBe(DEFAULT_STATE.mode);
      expect(restored.data.inputText).toBe('a b');
      expect(restored.data.encodeAsComponent).toBe(DEFAULT_STATE.encodeAsComponent);
      expect(restored.data.history).toEqual([]);
    }
  });

  it('keeps valid mode and filters invalid history entries', () => {
    const restored = deserializeState({
      mode: 'decode',
      inputText: 'a%20b',
      history: [
        { text: 'ok', createdAt: '2026-12-03T12:00:00.000Z' },
        { text: 42, createdAt: '2026-12-03T12:00:00.000Z' },
        'junk',
        null,
      ],
    });
    expect(restored.success).toBe(true);
    if (restored.success) {
      expect(restored.data.mode).toBe('decode');
      expect(restored.data.history).toEqual([
        { text: 'ok', createdAt: '2026-12-03T12:00:00.000Z' },
      ]);
    }
  });

  it('caps history at MAX_HISTORY entries', () => {
    const big = state({
      history: Array.from({ length: MAX_HISTORY + 5 }, (_, i) => ({
        text: `h${i}`,
        createdAt: `2026-12-03T00:00:0${i % 10}.000Z`,
      })),
    });
    const restored = deserializeState(JSON.parse(serializeState(big)));
    expect(restored.success).toBe(true);
    if (restored.success) expect(restored.data.history).toHaveLength(MAX_HISTORY);
  });
});

describe('withHistory', () => {
  it('prepends newest-first and caps at MAX_HISTORY', () => {
    const now = new Date('2026-12-03T12:00:00.000Z');
    const s1 = withHistory(state(), 'first', now);
    const s2 = withHistory(s1, 'second', now);
    expect(s2.history[0]?.text).toBe('second');
    expect(s2.history[1]?.text).toBe('first');
    const many = s2.history.concat(
      Array.from({ length: MAX_HISTORY }, (_, i) => ({
        text: `x${i}`,
        createdAt: '2026-12-03T11:00:00.000Z',
      }))
    );
    const capped = withHistory(state({ history: many }), 'top', now);
    expect(capped.history).toHaveLength(MAX_HISTORY);
    expect(capped.history[0]?.text).toBe('top');
  });
});

describe('tool definition', () => {
  it('exposes contract fields consistent with config', () => {
    expect(urlEncoderDecoderTool.id).toBe('url-encoder-decoder');
    expect(urlEncoderDecoderTool.name).toBe('Url Encoder Decoder');
    expect(urlEncoderDecoderTool.version).toBe('1.0.0');
    expect(urlEncoderDecoderTool.initialState).toEqual(DEFAULT_STATE);
    expect(typeof urlEncoderDecoderTool.serialize(state({ inputText: 'x' }))).toBe('string');
    expect(urlEncoderDecoderTool.deserialize({}).success).toBe(true);
    expect(urlEncoderDecoderTool.exporters).toHaveLength(4);
  });
});
