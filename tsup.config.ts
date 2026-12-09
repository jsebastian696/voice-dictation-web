import { defineConfig } from 'tsup';

export default defineConfig([
  {
    entry: { index: 'src/index.ts', element: 'src/element.ts', react: 'src/react.ts' },
    format: ['esm', 'cjs'],
    dts: true,
    sourcemap: true,
    clean: true,
    target: 'es2020',
    external: ['react'],
  },
  {
    // <script src=".../voice-dictation.global.js"> → window.VoiceDictation
    entry: { 'voice-dictation': 'src/global.ts' },
    format: ['iife'],
    globalName: 'VoiceDictation',
    minify: true,
    sourcemap: true,
    target: 'es2020',
    platform: 'browser',
    noExternal: [/.*/],
  },
]);
