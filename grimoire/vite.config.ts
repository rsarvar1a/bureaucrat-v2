import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// The shared rules and data live beside this workspace, not in it, so the dev server is let out
// of its own root to read them.
const clocktower = fileURLToPath(new URL('../clocktower', import.meta.url));

export default defineConfig({
  plugins: [react()],
  resolve: { alias: { '@clocktower': clocktower } },
  server: { fs: { allow: ['..'] } },
});
