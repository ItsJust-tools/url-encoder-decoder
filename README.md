# Url Encoder Decoder

Encode and decode URLs, query strings and path segments — 100% in your browser.

**Live:** [url-encoder-decoder.itsjust.tools](https://url-encoder-decoder.itsjust.tools)

## Features

- **Instant live output** — the result updates as you type, no submit button
- **Two directions** — `encodeURIComponent` for components or `encodeURI` for full URLs (toggle on the canvas)
- **Sample presets** — load example URLs, query strings and unicode text with one click
- **Swap input ↔ output** — flip direction and reuse the result as the new input
- **Undo / redo, clear and save-to-history** for recent conversions
- **Copy to clipboard** with toast feedback
- **Import/export** as `.itsjust.json` and image/PDF export of the canvas
- **Shareable URL state** — the share button puts the current input in the URL, so a link restores it exactly
- **Real working keyboard shortcuts** — no fake hotkeys; every listed key has a live handler
- **100% client-side** — your text never leaves the browser

## Keyboard shortcuts

| Key      | Action                      |
| -------- | --------------------------- |
| `E`      | Switch to encode mode       |
| `D`      | Switch to decode mode       |
| `U`      | Undo the last state change  |
| `R`      | Redo the last undone change |
| `C`      | Copy the result             |
| `Ctrl+B` | Toggle the sidebar          |
| `Ctrl+?` | Show this shortcut list     |

Shortcuts are ignored while you are typing in an input field.

## Development

```bash
npm install
npm run build -w @itsjust/core   # build shared core first
npm run dev
npm test
```

## Deployment

```bash
docker build -t itsjust-url-encoder-decoder .
```
