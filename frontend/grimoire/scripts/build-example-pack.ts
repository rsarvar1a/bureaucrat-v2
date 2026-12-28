import { EXAMPLE } from './example-pack';

/**
 * Writes the example rulepack (`example-pack.ts`) as the file a pack is, to import and to start
 * a pack of your own from:
 *
 *     bun run grimoire:pack:example
 *
 * It lands in `private/`, which git ignores and the site does not carry.
 */
const out = new URL('../private/harbour-lights.rulepack.json', import.meta.url).pathname;
await Bun.write(out, JSON.stringify(EXAMPLE, null, 1));
console.log(`Wrote ${out}. Import it from the Script pane.`);
