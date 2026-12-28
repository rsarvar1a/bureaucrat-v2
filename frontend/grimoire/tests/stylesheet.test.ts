import { describe, expect, test } from 'bun:test';
import { HOOKS, namesIn, placeAt, withHooks } from '../src/game/stylesheet';

const CSS = `
/* .not-this { --nor-this: 1 } */
:root { --bg: #efe6d1; --line: rgba(70, 48, 14, 0.22); }
:root[data-theme='dark'] { --bg: #14101c; }
.toolbar, .pane > .pane-head { padding: 0.5rem 1.25rem; color: var(--bg); }
@media (max-width: 40.5rem) { .seat-token[data-face='down'] .token { opacity: 0.5; } }
.sheet li[data-held] strong { color: red; }
`;

describe('the names a stylesheet goes by', () => {
  test('classes, data attributes with their values, and custom properties as first set', () => {
    const names = namesIn(CSS);
    expect(names.classes).toEqual(['pane', 'pane-head', 'seat-token', 'sheet', 'token', 'toolbar']);
    expect(names.attributes).toEqual([
      { name: 'data-face', values: ['down'] },
      { name: 'data-held', values: [] },
      { name: 'data-theme', values: ['dark'] },
    ]);
    expect(names.properties).toEqual([
      { name: '--bg', value: '#efe6d1' },
      { name: '--line', value: 'rgba(70, 48, 14, 0.22)' },
    ]);
  });

  test("the grimoire's own stylesheet gives up what it is known to hold", async () => {
    // The tokens and the script sheet are files of their own, shared with Feynmann; the editor reads all three, as here.
    const read = (path: string) => Bun.file(new URL(path, import.meta.url)).text();
    const names = namesIn(
      (
        await Promise.all(
          ['../../shared/theme/tokens.css', '../../shared/sheet/sheet.css', '../src/styles/app.css'].map(read),
        )
      ).join('\n'),
    );
    for (const name of ['toolbar', 'pane', 'token', 'stress']) expect(names.classes).toContain(name);
    expect(names.classes.every((name) => !/^\d/.test(name))).toBe(true);
    expect(names.properties.map((property) => property.name)).toContain('--modal-rgb');
    expect(names.attributes.map((attribute) => attribute.name)).toContain('data-held');
  });
});

describe("the hooks left for a stylesheet of the user's own", () => {
  test('each is offered, with its own values and those the rulepack gives', () => {
    const names = withHooks(namesIn(CSS), { 'data-character': ['imp', 'chef'], 'data-face': ['up'] });
    for (const hook of HOOKS) expect(names.attributes.map((attribute) => attribute.name)).toContain(hook.name);
    const of = (name: string) => names.attributes.find((attribute) => attribute.name === name)?.values;
    expect(of('data-character')).toEqual(['chef', 'imp']);
    expect(of('data-life')).toEqual(['alive', 'dead', 'spent']);
    // What the stylesheet already matched on is kept; a value given for no hook is not taken up.
    expect(of('data-face')).toEqual(['down']);
    expect(new Set(HOOKS.map((hook) => hook.name)).size).toBe(HOOKS.length);
  });
});

describe('where the caret is', () => {
  test('outside a rule: a class after its dot, an attribute in its bracket, else nothing', () => {
    expect(placeAt('.too')).toEqual({ kind: 'class', typed: 'too' });
    expect(placeAt('a { color: red; }\n.pane .')).toEqual({ kind: 'class', typed: '' });
    expect(placeAt('.token[da')).toEqual({ kind: 'attribute', typed: 'da' });
    expect(placeAt(".token[data-face='do")).toEqual({ kind: 'attribute-value', attribute: 'data-face', typed: 'do' });
    expect(placeAt('bod')).toEqual({ kind: 'none' });
    expect(placeAt('@media (max-width: 3.')).toEqual({ kind: 'none' });
  });

  test('inside one: a property, then a value, then a name within var()', () => {
    expect(placeAt('.pane { --mo')).toEqual({ kind: 'property', typed: '--mo' });
    expect(placeAt('.pane { color: red; back')).toEqual({ kind: 'property', typed: 'back' });
    expect(placeAt('.pane { color: v')).toEqual({ kind: 'value', typed: 'v' });
    expect(placeAt('.pane { color: var(--g')).toEqual({ kind: 'variable', typed: '--g' });
  });

  test('nothing is offered inside a comment', () => {
    expect(placeAt('.pane { /* .to')).toEqual({ kind: 'none' });
  });
});
