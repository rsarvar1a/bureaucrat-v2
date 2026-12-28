import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// What the two sites have in common (the theme's tokens, the script sheet) lives beside this
// workspace, not in it, so the dev server is let out of its own root to read it.
const shared = fileURLToPath(new URL('../shared', import.meta.url));
// The game's rules and data, which the bot reads too, are kept there as well.
const clocktower = fileURLToPath(new URL('../shared/clocktower', import.meta.url));
// Monaco's package lets a bundler at its scripts but not its stylesheets, and the editor is taken
// piece by piece (`components/CssEditor.tsx`), so its pieces are reached by their place on disk.
const monaco = fileURLToPath(new URL('./node_modules/monaco-editor/esm/vs', import.meta.url));

export default defineConfig({
  plugins: [react()],
  resolve: { alias: { '@clocktower': clocktower, '@shared': shared, 'monaco-vs': monaco } },
  server: { fs: { allow: ['..'] } },
});
