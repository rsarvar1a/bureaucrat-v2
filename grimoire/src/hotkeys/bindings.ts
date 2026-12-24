/**
 * A key and its modifiers. `code` is the physical key (`KeyG`, `Digit1`), so a binding means the
 * same on any layout; `mod` is Ctrl or, on a Mac, Command.
 */
export type Binding = { code: string; mod?: boolean; shift?: boolean; alt?: boolean };

export type KeyLike = { code: string; ctrlKey: boolean; metaKey: boolean; shiftKey: boolean; altKey: boolean };

const MODIFIERS = new Set([
  'ControlLeft',
  'ControlRight',
  'ShiftLeft',
  'ShiftRight',
  'AltLeft',
  'AltRight',
  'MetaLeft',
  'MetaRight',
]);

/** The binding a key press is, or null while only modifiers are down. */
export const bindingOf = (event: KeyLike): Binding | null =>
  MODIFIERS.has(event.code) || !event.code
    ? null
    : {
        code: event.code,
        ...(event.ctrlKey || event.metaKey ? { mod: true } : {}),
        ...(event.shiftKey ? { shift: true } : {}),
        ...(event.altKey ? { alt: true } : {}),
      };

export const keyOf = (binding: Binding): string =>
  `${binding.mod ? 'M-' : ''}${binding.shift ? 'S-' : ''}${binding.alt ? 'A-' : ''}${binding.code}`;

export const sameBinding = (a: Binding | null, b: Binding | null): boolean => !!a && !!b && keyOf(a) === keyOf(b);

const NAMES: Record<string, string> = {
  Comma: ',',
  Period: '.',
  Slash: '/',
  Backslash: '\\',
  Semicolon: ';',
  Quote: "'",
  BracketLeft: '[',
  BracketRight: ']',
  Minus: '-',
  Equal: '=',
  Backquote: '`',
  Escape: 'Esc',
  ArrowUp: '↑',
  ArrowDown: '↓',
  ArrowLeft: '←',
  ArrowRight: '→',
  Space: 'Space',
};

const keyName = (code: string): string =>
  NAMES[code] ??
  (code.startsWith('Key') ? code.slice(3) : code.startsWith('Digit') ? code.slice(5) : code.replace('Numpad', 'Num '));

/** A binding as a person reads it: `Ctrl+Shift+Z`. */
export const formatBinding = (binding: Binding | null, mac = false): string =>
  binding
    ? [
        binding.mod ? (mac ? '⌘' : 'Ctrl') : null,
        binding.shift ? 'Shift' : null,
        binding.alt ? 'Alt' : null,
        keyName(binding.code),
      ]
        .filter(Boolean)
        .join('+')
    : '—';

/** What the user has changed: an action id to its new binding, or to null for none at all. */
export type Overrides = Record<string, Binding | null>;

export type Bound<Id extends string> = { id: Id; default: Binding | null };

/** Every action's binding in force: the override where there is one, else the default. */
export const effective = <Id extends string>(
  actions: readonly Bound<Id>[],
  overrides: Overrides,
): Record<Id, Binding | null> =>
  Object.fromEntries(
    actions.map((action) => [action.id, action.id in overrides ? (overrides[action.id] ?? null) : action.default]),
  ) as Record<Id, Binding | null>;

/**
 * The actions that share a binding with another, each mapped to the ones it collides with. With
 * `together`, two that are never live at once may share a key.
 */
export const conflicts = <Id extends string>(
  bindings: Record<Id, Binding | null>,
  together: (a: Id, b: Id) => boolean = () => true,
): Partial<Record<Id, Id[]>> => {
  const byKey = new Map<string, Id[]>();
  for (const [id, binding] of Object.entries(bindings) as [Id, Binding | null][]) {
    if (!binding) continue;
    byKey.set(keyOf(binding), [...(byKey.get(keyOf(binding)) ?? []), id]);
  }
  const out: Partial<Record<Id, Id[]>> = {};
  for (const ids of byKey.values()) {
    if (ids.length < 2) continue;
    for (const id of ids) {
      const others = ids.filter((other) => other !== id && together(id, other));
      if (others.length > 0) out[id] = others;
    }
  }
  return out;
};

/** The first action bound to this key press, of those `usable` just now. */
export const actionFor = <Id extends string>(
  bindings: Record<Id, Binding | null>,
  pressed: Binding,
  usable: (id: Id) => boolean = () => true,
): Id | null => {
  for (const [id, binding] of Object.entries(bindings) as [Id, Binding | null][]) {
    if (sameBinding(binding, pressed) && usable(id)) return id;
  }
  return null;
};
