import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';

// What the two sites have in common (the theme's tokens, the script sheet) lives beside this
// workspace, so the dev server is let out of its own root to read it.
const shared = fileURLToPath(new URL('../shared', import.meta.url));

/**
 * The built page may run only its own script and may talk only to itself and the API the assistant
 * uses. A user's key is held on this page, so script from anywhere else must have no way in and no
 * way to send anything out. Pictures in a rulepack may still be fetched (`img-src https:`), and a
 * theme of the user's own may name a family at Google Fonts, whose stylesheet and files are fetched
 * (and, for the editor's list of suggestions, read). A theme's own CSS is not applied here. The dev
 * server injects script of its own, so this is for the build alone.
 */
const POLICY = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "img-src 'self' data: blob: https:",
  "font-src 'self' https://fonts.gstatic.com",
  "connect-src 'self' https://api.anthropic.com https://fonts.googleapis.com",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'none'",
].join('; ');
const policy: Plugin = {
  name: 'content-security-policy',
  apply: 'build',
  transformIndexHtml: (html) =>
    html.replace('<head>', '<head>\n    <meta http-equiv="Content-Security-Policy" content="' + POLICY + '" />'),
};

export default defineConfig({
  plugins: [react(), policy],
  resolve: { alias: { '@shared': shared } },
  server: { port: 5183, fs: { allow: ['..'] } },
});
