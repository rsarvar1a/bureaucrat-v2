// Looks at dist/ before it is uploaded and refuses a build that is not the whole site. A rulepack
// built where the formal almanac (docs/causal) could not be read has no triggers, no night-sheet
// reminders and no rules for the assistant, and plays differently: that must never be what is
// served. Nor may the official art be, nor a page without its Content-Security-Policy.

import type { Rulepack } from '../src/pack/types';

const DIST = new URL('../dist/', import.meta.url).pathname;
const wrong: string[] = [];
const text = async (path: string) => ((await Bun.file(DIST + path).exists()) ? Bun.file(DIST + path).text() : null);

const page = await text('index.html');
if (!page) wrong.push('dist/index.html is missing: run the build first');
else if (!page.includes('http-equiv="Content-Security-Policy"'))
  wrong.push('dist/index.html has no Content-Security-Policy');

const index = await text('packs/index.json'),
  listed = index ? (JSON.parse(index) as { file: string }[]) : [];
if (listed.length === 0) wrong.push('dist/packs/index.json lists no rulepack');
for (const { file } of listed) {
  const raw = await text('packs/' + file);
  if (!raw) {
    wrong.push('dist/packs/' + file + ' is listed and missing');
    continue;
  }
  const pack = JSON.parse(raw) as Rulepack,
    count = (has: (c: Rulepack['characters'][number]) => unknown) => pack.characters.filter(has).length,
    rules = (pack.theory ?? []).filter((doc) => doc.text.trim().length > 0).length;
  if (pack.variant !== 'community icons')
    wrong.push(file + ' is the "' + pack.variant + '" printing: only the community icons are served');
  if (count((c) => c.parts?.length) === 0) wrong.push(file + ' has no ability in parts');
  if (count((c) => c.trigger) === 0 || count((c) => c.nightEntry) === 0 || count((c) => c.formal) === 0)
    wrong.push(file + ' was built without the formal almanac (docs/causal/almanac): no triggers, no reminders');
  if (rules < 3) wrong.push(file + ' was built without the rules as text (docs/causal): ' + rules + ' of 3 parts');
  console.log(
    file +
      ': ' +
      pack.characters.length +
      ' characters, ' +
      count((c) => c.parts?.length) +
      ' with parts, ' +
      count((c) => c.trigger) +
      ' triggers, ' +
      rules +
      ' parts of the rules, revision ' +
      pack.revision,
  );
}
if (!(await text('kernel/Kernel verification.feynmann.json')))
  wrong.push('dist/kernel has no Kernel verification archive: run the kernel before the build');

if (wrong.length > 0) {
  console.error('Not deployable:\n' + wrong.map((line) => '  - ' + line).join('\n'));
  process.exit(1);
}
console.log('dist/ is the whole site.');
