/**
 * What a stylesheet of the user's own can be written against: the names the grimoire's own
 * stylesheet goes by. Pure: read out of that stylesheet's text, so the editor's suggestions are
 * the page as it is built and never a list kept by hand.
 */
export type Names = {
  /** Every class a rule is written for, without its dot. */
  classes: string[];
  /** Every `data-` attribute a rule looks at, with the values it is looked for. */
  attributes: { name: string; values: string[] }[];
  /** Every custom property, with what the light theme sets it to. */
  properties: { name: string; value: string }[];
};

/**
 * The state the page says of itself in `data-` attributes that the grimoire's own stylesheet has
 * no rule for: they are there for a stylesheet of the user's. Kept here so the editor can offer
 * them; `on` is the selector each is found on. One whose values depend on the rulepack has none
 * here (`withHooks` is given them).
 */
export const HOOKS: readonly { name: string; on: string; about: string; values?: readonly string[] }[] = [
  { name: 'data-pack', on: ':root', about: "the rulepack's id" },
  { name: 'data-script', on: ':root', about: "the script's id, or custom" },
  { name: 'data-night', on: ':root', about: 'which night the sheet is on', values: ['first', 'other'] },
  { name: 'data-players', on: ':root', about: 'how many seats there are' },
  { name: 'data-grim', on: ':root', about: 'the grimoire', values: ['shown', 'hidden', 'reveal'] },
  { name: 'data-character', on: '.token, .rtoken, .seat, .reminder, .sheet li', about: "the character's id" },
  { name: 'data-team', on: '.token, .rtoken, .seat, .sheet li', about: "the character's type" },
  { name: 'data-alignment', on: '.token, .seat, .sheet li', about: 'the side it is on' },
  { name: 'data-turned', on: '.token, .seat, .sheet li', about: 'not on the side its character starts on' },
  { name: 'data-setup', on: '.token, .seat, .sheet li', about: 'a character that changes the setup' },
  {
    name: 'data-life',
    on: '.seat',
    about: 'alive, dead, or dead with the vote spent',
    values: ['alive', 'dead', 'spent'],
  },
  { name: 'data-seat', on: '.seat', about: 'its place at the table, from 1' },
  { name: 'data-named', on: '.seat', about: 'somebody sits in it' },
  { name: 'data-vacant', on: '.seat', about: 'it holds no character' },
  { name: 'data-reminders', on: '.seat', about: 'how many reminders it has' },
  { name: 'data-held', on: '.sheet li', about: 'a character somebody holds' },
  { name: 'data-dead', on: '.sheet li, .who', about: 'everybody who holds it is dead' },
  { name: 'data-custom', on: '.rtoken, .reminder', about: 'a reminder of no character' },
  { name: 'data-pane', on: '.pane', about: 'which pane is open' },
  { name: 'data-panel', on: '.panel', about: 'which panel it is', values: ['extras', 'bluffs', 'right', 'notes'] },
  { name: 'data-action', on: '.tool', about: 'the toolbar button, by its action' },
];

/** A stylesheet's names with the hooks added, each hook's values being its own and any `given` for it. */
export const withHooks = (names: Names, given: Record<string, readonly string[]> = {}): Names => {
  const attributes = new Map(names.attributes.map(({ name, values }) => [name, new Set(values)]));
  for (const hook of HOOKS) {
    const values = attributes.get(hook.name) ?? new Set<string>();
    for (const value of [...(hook.values ?? []), ...(given[hook.name] ?? [])]) values.add(value);
    attributes.set(hook.name, values);
  }
  return {
    ...names,
    attributes: [...attributes]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([name, values]) => ({ name, values: [...values].sort((a, b) => a.localeCompare(b)) })),
  };
};

const uncommented = (css: string) => css.replace(/\/\*[\s\S]*?\*\//g, ' ');

export const namesIn = (css: string): Names => {
  const text = uncommented(css);
  const classes = new Set<string>();
  const attributes = new Map<string, Set<string>>();
  // What stands before a brace is a selector (or an at-rule's condition, which names none of these).
  for (const [, prelude = ''] of text.matchAll(/(?<=^|[{};])([^{};]+)\{/g)) {
    if (prelude.trim().startsWith('@')) continue;
    for (const [, name = ''] of prelude.matchAll(/\.(-?[A-Za-z_][\w-]*)/g)) classes.add(name);
    for (const [, name = '', , value] of prelude.matchAll(/\[(data-[\w-]+)(\W?=\s*['"]?([\w-]+)['"]?)?\s*\]/g)) {
      const values = attributes.get(name) ?? new Set<string>();
      if (value) values.add(value);
      attributes.set(name, values);
    }
  }
  const properties = new Map<string, string>();
  for (const [, name = '', value = ''] of text.matchAll(/(?:^|[{;\s])(--[A-Za-z][\w-]*)\s*:\s*([^;{}]+)/g))
    if (!properties.has(name)) properties.set(name, value.trim().replace(/\s+/g, ' '));
  const sorted = <Item>(items: Iterable<Item>, key: (item: Item) => string) =>
    [...items].sort((a, b) => key(a).localeCompare(key(b)));
  return {
    classes: sorted(classes, (name) => name),
    attributes: sorted(attributes, ([name]) => name).map(([name, values]) => ({
      name,
      values: sorted(values, (value) => value),
    })),
    properties: sorted(properties, ([name]) => name).map(([name, value]) => ({ name, value })),
  };
};

/**
 * Where in a stylesheet the text before the caret leaves it, and what has been typed of the name
 * there: outside any rule a selector is being written (a class after a dot, an attribute in a
 * bracket), inside one a property, or after its colon a value (and within `var(` a property's name).
 */
export type Place =
  | { kind: 'class' | 'attribute' | 'property' | 'value' | 'variable'; typed: string }
  | { kind: 'attribute-value'; attribute: string; typed: string }
  | { kind: 'none' };

export const placeAt = (before: string): Place => {
  const text = uncommented(before.replace(/\/\*(?![\s\S]*\*\/)[\s\S]*$/, ''));
  if (text.length !== uncommented(before).length) return { kind: 'none' };
  const depth = (text.match(/\{/g)?.length ?? 0) - (text.match(/\}/g)?.length ?? 0);
  if (depth <= 0) {
    const selector = text.slice(Math.max(text.lastIndexOf('}'), text.lastIndexOf(';')) + 1);
    if (selector.trimStart().startsWith('@')) return { kind: 'none' };
    const value = /\[(data-[\w-]+)\W?=\s*['"]?([\w-]*)$/.exec(selector);
    if (value) return { kind: 'attribute-value', attribute: value[1] ?? '', typed: value[2] ?? '' };
    const attribute = /\[([\w-]*)$/.exec(selector);
    if (attribute) return { kind: 'attribute', typed: attribute[1] ?? '' };
    const named = /\.([\w-]*)$/.exec(selector);
    return named ? { kind: 'class', typed: named[1] ?? '' } : { kind: 'none' };
  }
  const declaration = text.slice(Math.max(text.lastIndexOf('{'), text.lastIndexOf(';'), text.lastIndexOf('}')) + 1);
  const colon = declaration.indexOf(':');
  if (colon < 0) return { kind: 'property', typed: /[\w-]*$/.exec(declaration)?.[0] ?? '' };
  const value = declaration.slice(colon + 1);
  const inVar = /var\(\s*([\w-]*)$/.exec(value);
  if (inVar) return { kind: 'variable', typed: inVar[1] ?? '' };
  return { kind: 'value', typed: /[\w-]*$/.exec(value)?.[0] ?? '' };
};
