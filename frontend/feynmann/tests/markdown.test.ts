import { expect, test } from 'bun:test';
import { blocks, inline } from '../src/markdown';

test('marks within a line', () => {
  expect(inline('a **b** and *c* and `d_e` ~~f~~')).toEqual([
    'a ',
    { t: 'b', kids: ['b'] },
    ' and ',
    { t: 'i', kids: ['c'] },
    ' and ',
    { t: 'code', text: 'd_e' },
    ' ',
    { t: 's', kids: ['f'] },
  ]);
  expect(inline('**bold with *both***')).toEqual([{ t: 'b', kids: ['bold with ', { t: 'i', kids: ['both'] }] }]);
});

test('an underscore inside a word is the word, and an escaped mark is itself', () => {
  expect(inline('set_character and do_end')).toEqual(['set_character and do_end']);
  expect(inline('_soft_ but not snake_case_name')).toEqual([{ t: 'i', kids: ['soft'] }, ' but not snake_case_name']);
  expect(inline('2 \\* 3 \\* 4')).toEqual(['2 * 3 * 4']);
});

test('a link goes somewhere ordinary or is only its words', () => {
  expect(inline('[the wiki](https://example.com/a)')).toEqual([
    { t: 'a', href: 'https://example.com/a', kids: ['the wiki'] },
  ]);
  expect(inline('[click](javascript:alert(1))')).toEqual(['click)']);
  expect(inline('[x](data:text/html,hi)')).toEqual(['x']);
});

test('headings, rules, quotes and paragraphs', () => {
  expect(blocks('# Night 1\n\nThe Poisoner acts\nfirst.\n\n---\n> quoted **text**')).toEqual([
    { t: 'h', level: 1, kids: ['Night 1'] },
    { t: 'p', kids: ['The Poisoner acts\nfirst.'] },
    { t: 'hr' },
    { t: 'quote', blocks: [{ t: 'p', kids: ['quoted ', { t: 'b', kids: ['text'] }] }] },
  ]);
});

test('lists, numbered from where they start, nested by their indent', () => {
  const [list] = blocks('3. first\n4. second\n   - inner a\n   - inner b\n5. third');
  expect(list).toMatchObject({ t: 'list', ordered: true, start: 3 });
  if (list?.t !== 'list') throw new Error('not a list');
  expect(list.items.length).toBe(3);
  expect(list.items[1]).toEqual([
    { t: 'p', kids: ['second'] },
    { t: 'list', ordered: false, start: 1, items: [[{ t: 'p', kids: ['inner a'] }], [{ t: 'p', kids: ['inner b'] }]] },
  ]);
  // a paragraph straight after a list is not part of it, and a list straight after a paragraph is one
  expect(blocks('Steps:\n- one\n- two\n\nThen this.').map((b) => b.t)).toEqual(['p', 'list', 'p']);
});

test('code is kept as written, and a fence left open runs to the end', () => {
  expect(blocks('```json\n{ "do": "end" }\n  **not bold**\n```\nafter')).toEqual([
    { t: 'code', lang: 'json', text: '{ "do": "end" }\n  **not bold**' },
    { t: 'p', kids: ['after'] },
  ]);
  expect(blocks('```\nstill coming')).toEqual([{ t: 'code', lang: '', text: 'still coming' }]);
});

test('a table', () => {
  expect(blocks('| Seat | Role |\n|---|:--|\n| Ann | *Imp* |\n| Bo | Chef |')).toEqual([
    {
      t: 'table',
      head: [['Seat'], ['Role']],
      rows: [
        [['Ann'], [{ t: 'i', kids: ['Imp'] }]],
        [['Bo'], ['Chef']],
      ],
    },
  ]);
});
