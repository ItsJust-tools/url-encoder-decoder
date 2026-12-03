import type { ToolConfig } from '@itsjust/core';

const toolConfig = {
  id: 'url-encoder-decoder',
  name: 'Url Encoder Decoder',
  description:
    '100% client-side URL encoder decoder. Encode and decode URLs and query strings with instant live output, presets, undo/redo, import/export and shareable URL state.',
  version: '1.0.0',
  exportFormats: ['json', 'png', 'jpeg', 'webp', 'pdf'],
  features: {
    export: true,
    autoSave: true,
    undoRedo: true,
    sidebar: true,
    statusBar: true,
    darkMode: true,
  },
  theme: {
    accent: '#0ea5e9',
    accentHover: '#0284c7',
    accentSubtle: 'rgba(14, 165, 233, 0.12)',
    brand: 'Url Encoder Decoder',
    icon: '🔗',
  },
  shortcuts: [
    {
      title: 'Url Encoder Decoder',
      shortcuts: [
        { keys: 'E', label: 'Encode', description: 'switch to encode mode' },
        { keys: 'D', label: 'Decode', description: 'switch to decode mode' },
        { keys: 'U', label: 'Undo', description: 'undo the last state change' },
        { keys: 'R', label: 'Redo', description: 'redo the last undone state change' },
        {
          keys: 'C',
          label: 'Copy result',
          description: 'copy the current result to the clipboard',
        },
      ],
    },
  ],
} satisfies ToolConfig;

export default toolConfig;
