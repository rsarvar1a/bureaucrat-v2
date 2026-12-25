import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// The shared rules and data live beside this workspace, not in it, so the dev server is let out
// of its own root to read them.
const clocktower = fileURLToPath(new URL('../clocktower', import.meta.url));
// Monaco's package lets a bundler at its scripts but not its stylesheets, and the editor is taken
// piece by piece (`components/CssEditor.tsx`), so its pieces are reached by their place on disk.
const monaco = fileURLToPath(new URL('./node_modules/monaco-editor/esm/vs', import.meta.url));

export default defineConfig({
  plugins: [react()],
  resolve: { alias: { '@clocktower': clocktower, 'monaco-vs': monaco } },
  server: { fs: { allow: ['..'] } },
});
