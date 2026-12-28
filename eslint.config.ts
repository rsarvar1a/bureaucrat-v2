import js from '@eslint/js';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';
import tseslint from 'typescript-eslint';
import { defineConfig, globalIgnores } from 'eslint/config';
import type { ESLint, Linter } from 'eslint';

const forbid = (groups: string[], message: string): Linter.RulesRecord => ({
  'no-restricted-imports': ['error', { patterns: [{ group: groups, message }] }],
});

export default defineConfig([
  globalIgnores([
    // docs/ is scratch, except the stub bot (`docs/*`, not `docs/`, so that it can be let back in).
    'docs/*',
    '!docs/tools/',
    'frontend/grimoire/dist/',
    'frontend/grimoire/public/',
    'frontend/feynmann/dist/',
    'frontend/feynmann/private/',
    'frontend/feynmann/public/packs/',
  ]),

  {
    files: ['**/*.{js,mjs,cjs,jsx,ts,mts,cts,tsx}'],
    plugins: { js },
    extends: ['js/recommended'],
    languageOptions: { globals: globals.browser },
  },
  tseslint.configs.recommended,

  {
    files: ['bureaucrat/engine/**/*.ts'],
    rules: forbid(['**/impl/**'], 'engine must not depend on impl - take it as an argument instead.'),
  },
  {
    files: [
      'bureaucrat/utilities/**/*.ts',
      'bureaucrat/schema/**/*.ts',
      'bureaucrat/drizzle/**/*.ts',
      'bureaucrat/strings/**/*.ts',
    ],
    rules: forbid(
      ['**/engine/**', '**/impl/**'],
      'this tier is the bottom of the stack; nothing above it may be used.',
    ),
  },
  {
    files: ['frontend/shared/clocktower/**/*.ts'],
    rules: forbid(
      ['**/bureaucrat/**', '**/grimoire/**', '**/feynmann/**'],
      'clocktower is shared by the bot and the grimoire; it may depend on neither, nor on Feynmann.',
    ),
  },
  {
    files: ['frontend/grimoire/**/*.{ts,tsx}'],
    // The plugin's own typings describe its configs more loosely than ESLint's do.
    plugins: { 'react-hooks': reactHooks as unknown as ESLint.Plugin },
    rules: {
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'warn',
      ...forbid(['**/bureaucrat/**'], 'the grimoire shares clocktower/ with the bot and nothing else.'),
    },
  },
  {
    // Everything in shared/ but the game's rules, which have the rule above.
    files: ['frontend/shared/**/*.{ts,tsx}'],
    ignores: ['frontend/shared/clocktower/**'],
    plugins: { 'react-hooks': reactHooks as unknown as ESLint.Plugin },
    rules: {
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'warn',
      ...forbid(
        ['**/bureaucrat/**', '**/grimoire/**', '**/feynmann/**', '**/clocktower/**'],
        'this part of shared/ is what the two sites have in common; it may depend on neither, nor on the bot or the game.',
      ),
    },
  },
  {
    files: ['frontend/feynmann/**/*.{ts,tsx}'],
    plugins: { 'react-hooks': reactHooks as unknown as ESLint.Plugin },
    rules: {
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'warn',
      ...forbid(
        ['**/bureaucrat/**', '**/grimoire/**', '**/clocktower/**'],
        'Feynmann stands alone: a game reaches it as a rulepack.',
      ),
    },
  },
  {
    // A game reaches the app as a rulepack and no other way: of clocktower/ its source may read
    // only the contract it keeps with the bot. The scripts that build the Clocktower packs, and
    // the tests that check them, read the rest.
    files: ['frontend/grimoire/src/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            { group: ['**/bureaucrat/**'], message: 'the grimoire shares clocktower/ with the bot and nothing else.' },
            {
              regex: '(@clocktower|clocktower)/(?!state$|pack$)',
              message: 'the grimoire knows a game only as a rulepack: of clocktower/ it may import state and pack.',
            },
            { group: ['**/scripts/**'], message: 'the app is not built from its build scripts.' },
          ],
        },
      ],
    },
  },
]);
