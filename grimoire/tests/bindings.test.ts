import { describe, expect, test } from 'bun:test';
import { ACTIONS, together, usable } from '../src/hotkeys/actions';
import { actionFor, bindingOf, conflicts, effective, formatBinding, sameBinding } from '../src/hotkeys/bindings';

const key = (
  code: string,
  mods: Partial<{ ctrlKey: boolean; metaKey: boolean; shiftKey: boolean; altKey: boolean }> = {},
) => ({
  code,
  ctrlKey: false,
  metaKey: false,
  shiftKey: false,
  altKey: false,
  ...mods,
});

describe('reading a key press', () => {
  test('Ctrl and Command are the same modifier', () => {
    expect(sameBinding(bindingOf(key('KeyZ', { ctrlKey: true })), bindingOf(key('KeyZ', { metaKey: true })))).toBe(
      true,
    );
  });

  test('a modifier on its own is not a binding yet', () => {
    expect(bindingOf(key('ShiftLeft', { shiftKey: true }))).toBeNull();
  });

  test('modifiers tell bindings apart', () => {
    expect(sameBinding({ code: 'KeyZ', mod: true }, { code: 'KeyZ', mod: true, shift: true })).toBe(false);
    expect(sameBinding(null, null)).toBe(false);
  });
});

describe('writing a binding out', () => {
  test('letters, digits, punctuation and modifiers', () => {
    expect(formatBinding({ code: 'KeyG' })).toBe('G');
    expect(formatBinding({ code: 'Digit4' })).toBe('4');
    expect(formatBinding({ code: 'Comma' })).toBe(',');
    expect(formatBinding({ code: 'KeyZ', mod: true, shift: true })).toBe('Ctrl+Shift+Z');
    expect(formatBinding({ code: 'KeyZ', mod: true }, true)).toBe('⌘+Z');
    expect(formatBinding(null)).toBe('—');
  });
});

describe('the defaults', () => {
  const defaults = effective(ACTIONS, {});

  test('the modes are on the number keys', () => {
    expect(defaults['pane.seats']).toEqual({ code: 'Digit1' });
    expect(defaults['pane.script']).toEqual({ code: 'Digit2' });
    expect(defaults['pane.npcs']).toEqual({ code: 'Digit3' });
    expect(defaults['pane.selection']).toEqual({ code: 'Digit4' });
    expect(defaults['pane.grimoire']).toEqual({ code: 'Digit5' });
    expect(defaults['pane.reveal']).toEqual({ code: 'Digit6' });
  });

  test('no two actions share a key out of the box', () => {
    expect(conflicts(defaults, together)).toEqual({});
  });

  test('E is the gamestate in the game and the result in the reveal', () => {
    expect(actionFor(defaults, { code: 'KeyE' }, (id) => usable(id, false))).toBe('pane.state');
    expect(actionFor(defaults, { code: 'KeyE' }, (id) => usable(id, true))).toBe('reveal.result');
  });

  test('in the reveal only the modes, its own keys, settings, closing and undoing are live', () => {
    const live = ACTIONS.map((action) => action.id).filter((id) => usable(id, true));
    expect(live).toEqual([
      'pane.seats',
      'pane.script',
      'pane.npcs',
      'pane.selection',
      'pane.grimoire',
      'pane.reveal',
      'pane.settings',
      'pane.close',
      'edit.undo',
      'edit.redo',
      'reveal.result',
    ]);
    expect(actionFor(defaults, { code: 'KeyG' }, (id) => usable(id, true))).toBeNull();
  });

  test('a reveal key moved onto a key the reveal keeps is a clash; onto one it does not, is not', () => {
    expect(conflicts(effective(ACTIONS, { 'reveal.result': { code: 'Digit1' } }), together)['reveal.result']).toEqual([
      'pane.seats',
    ]);
    expect(conflicts(effective(ACTIONS, { 'reveal.result': { code: 'KeyG' } }), together)).toEqual({});
  });

  test('a key finds its action', () => {
    expect(actionFor(defaults, { code: 'Digit4' })).toBe('pane.selection');
    expect(actionFor(defaults, { code: 'KeyZ', mod: true, shift: true })).toBe('edit.redo');
    expect(actionFor(defaults, { code: 'KeyQ' })).toBeNull();
  });
});

describe('overrides', () => {
  test('an override replaces the default and null unbinds', () => {
    const bindings = effective(ACTIONS, { 'grim.toggle': { code: 'KeyH' }, 'seat.add': null });
    expect(bindings['grim.toggle']).toEqual({ code: 'KeyH' });
    expect(bindings['seat.add']).toBeNull();
    expect(actionFor(bindings, { code: 'KeyG' })).toBeNull();
    expect(actionFor(bindings, { code: 'KeyA' })).toBeNull();
  });

  test('a clash names both sides', () => {
    const clash = conflicts(effective(ACTIONS, { 'grim.toggle': { code: 'Digit1' } }));
    expect(clash['grim.toggle']).toEqual(['pane.seats']);
    expect(clash['pane.seats']).toEqual(['grim.toggle']);
  });
});
