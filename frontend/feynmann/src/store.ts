// The one store: the scenarios this browser keeps and the folders they are in, the one that is open
// (its game tree, and what is selected in it), and the rulepacks. Scenarios are kept in localStorage,
// a rulepack (megabytes, with its pictures) in IndexedDB. No rulepack is part of the app: a new
// browser has none until one is added, and a scenario names the one it is played with.

import { create } from 'zustand';
import {
  addFolder,
  copyItems,
  countIncoming,
  EMPTY,
  filesIn,
  foldersIn,
  freeName,
  lockOrder,
  moveItems,
  placeImport,
  removeItems,
  renameFolder,
  reorderFiles,
  reviveLibrary,
  type Item,
  type Library,
  type Sort,
} from '@shared/library/library';
import {
  answer,
  emptyTree,
  goto,
  insert,
  play,
  prune,
  redo,
  reviveTree,
  sibling,
  tag,
  undo,
  worlds,
  type ScriptChoice,
  type Tree,
} from './engine/tree';
import { apply } from './engine/mutate';
import type { Answers, Mutation, World } from './engine/types';
import { onScript } from './pack/script';
import { BLANK, infoOf, NO_PACK, type PackInfo, type Rulepack } from './pack/types';
import { askPack, dropPack, keepPack, olderPack } from './packs';
import { newScenario, readScenarios, reviveScenario, type Scenario } from './scenario';

const KEY = 'feynmann.scenarios',
  PACKS_KEY = 'feynmann.packs',
  /** Where the one scenario was kept before several were. */
  OLD_TREE = 'feynmann.tree';
export type Selection = { kind: 'player' | 'instance' | 'field'; id: string } | null;
/** Why there is no rulepack to draw the open scenario with, when there is none. */
export type PackState = 'ready' | 'none' | 'reading' | 'missing';

const newId = (): string => crypto.randomUUID();
const stored = (key: string): unknown => {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null') as unknown;
  } catch {
    return null; // a damaged save starts afresh
  }
};

type Kept = { scenarios: Record<string, Scenario>; currentId: string; library: Library };
/** Whether what was read is the one scenario of an older build, whose rulepack is yet to be found. */
let older = false;
const load = (): Kept => {
  const saved = (stored(KEY) ?? {}) as { scenarios?: unknown; currentId?: unknown; library?: unknown },
    scenarios: Record<string, Scenario> = {};
  for (const raw of Object.values(
    (saved.scenarios && typeof saved.scenarios === 'object' ? saved.scenarios : {}) as object,
  )) {
    const scenario = reviveScenario(raw, newId);
    if (scenario) scenarios[scenario.id] = scenario;
  }
  if (Object.keys(scenarios).length === 0) {
    const tree = reviveTree(stored(OLD_TREE)),
      first = { ...newScenario(newId(), 'Scenario', NO_PACK), ...(tree ? { tree } : {}) };
    older = tree !== null && Object.keys(tree.nodes).length > 1;
    return { scenarios: { [first.id]: first }, currentId: first.id, library: EMPTY };
  }
  const currentId =
    typeof saved.currentId === 'string' && scenarios[saved.currentId] ? saved.currentId : Object.keys(scenarios)[0]!;
  return { scenarios, currentId, library: reviveLibrary(saved.library, Object.keys(scenarios)) };
};
const loadInstalled = (): PackInfo[] => {
  const raw = stored(PACKS_KEY);
  return Array.isArray(raw)
    ? raw.filter(
        (info): info is PackInfo =>
          !!info && typeof info === 'object' && typeof info.id === 'string' && typeof info.name === 'string',
      )
    : [];
};

// The packs that have been read, and for each the function from a tree to its worlds, which
// remembers every state it has worked out.
const read = new Map<string, Rulepack>();
const ats = new WeakMap<Rulepack, (tree: Tree, id: string) => World>();
const atOf = (pack: Rulepack) => {
  let at = ats.get(pack);
  if (!at) ats.set(pack, (at = worlds(pack)));
  return at;
};

type Store = Kept & {
  /** The tree of the scenario that is open: the one `scenarios` holds for it. */
  tree: Tree;
  /** The rulepacks this browser keeps. */
  installed: PackInfo[];
  /**
   * The open scenario's rulepack as its script leaves it (`onScript`: the jinxes of the script's pairs),
   * or the blank one while there is none to draw it with (`packState`).
   */
  pack: Rulepack;
  packState: PackState;
  at: (tree: Tree, id: string) => World;
  selected: Selection;
  /** Steps go in before what follows the cursor, rather than starting a variation. */
  inserting: boolean;
  setInserting: (inserting: boolean) => void;
  setScript: (script: ScriptChoice | null) => void;
  /**
   * Takes a step at the cursor, and answers whether it was taken. One the rules do not allow is not
   * put in the tree: `refusal` says why, and the scenario is as it was.
   */
  play: (mutation: Mutation) => boolean;
  /** Why the last step asked for was not taken, until another is. */
  refusal: string | null;
  /** A choice of the Storyteller's inside the step at the cursor. Answers whether it was taken. */
  answer: (key: string, value: Answers[string]) => boolean;
  move: (how: 'undo' | 'redo' | 'next' | 'previous') => void;
  goto: (id: string) => void;
  prune: (id: string) => void;
  tag: (id: string, text: string) => void;
  select: (selected: Selection) => void;

  /** Makes a scenario in a folder, of the rulepack and on the script the open one is, and opens it. */
  create: (folder?: string | null) => string;
  open: (id: string) => void;
  rename: (id: string, name: string) => void;
  addFolder: (parent: string | null) => string;
  renameFolder: (id: string, name: string) => void;
  moveItems: (items: readonly Item[], to: string | null) => void;
  reorder: (ids: readonly string[], to: string | null, before: string | null, sort: Sort) => void;
  lockOrder: (sort: Sort) => void;
  /** Copies into a folder; answers what was made there. */
  copy: (items: readonly Item[], to: string | null) => Item[];
  /** Deletes scenarios, and folders with all that is in them. There is always one left: an empty one if need be. */
  removeItems: (items: readonly Item[]) => void;
  /** Sets down what a file held, in a folder. Answers how many scenarios came in, or null if it held none and no folder. */
  importInto: (raw: unknown, to: string | null) => number | null;

  /**
   * Keeps a rulepack, in place of any of the same id. The open scenario is played with it if it had
   * none, or was waiting for this one. `beside`, a pack that is already here is left as it is.
   */
  install: (pack: Rulepack, beside?: boolean) => Promise<void>;
  removePack: (id: string) => Promise<void>;
  /**
   * Plays the open scenario with another rulepack. One that already has steps is left as it is,
   * and a new one of that pack is opened instead: steps mean nothing in another game.
   */
  playWith: (id: string) => Promise<void>;
  /** Reads the open scenario's rulepack again, when what is kept may have changed under it. */
  redraw: () => void;
};

const first = load();

export const useStore = create<Store>((set, get) => {
  /** One change to the open scenario's tree, which is kept with the time it was made. */
  const change = (make: (tree: Tree, s: Store) => Tree) =>
    set((s) => {
      const tree = make(s.tree, s),
        scenario = s.scenarios[s.currentId];
      if (tree === s.tree || !scenario) return {};
      return { tree, scenarios: { ...s.scenarios, [s.currentId]: { ...scenario, tree, updatedAt: Date.now() } } };
    });
  /**
   * A pack the list names, read. One that storage turns out not to hold is struck from the list, so
   * it is offered to be added again and is never a row that does nothing when pressed.
   */
  const kept = async (id: string): Promise<Rulepack | null> => {
    const have = read.get(id);
    if (have) return have;
    const pack = await askPack(id);
    if (pack === 'shut') return null;
    if (pack) read.set(id, pack);
    else if (get().installed.some((info) => info.id === id))
      set({ installed: get().installed.filter((info) => info.id !== id) });
    return pack;
  };
  /** Draws the open scenario with its rulepack, reading the pack if it has not been read. */
  const draw = () => {
    const id = get().scenarios[get().currentId]?.pack ?? NO_PACK,
      have = read.get(id);
    if (have) {
      const on = onScript(have, get().tree.script);
      return set({ pack: on, at: atOf(on), packState: 'ready' });
    }
    set({ pack: BLANK, at: atOf(BLANK), packState: id === NO_PACK ? 'none' : 'reading' });
    if (id === NO_PACK) return;
    void kept(id).then((pack) => {
      // The scenario that was waiting may not be the open one any more.
      if ((get().scenarios[get().currentId]?.pack ?? NO_PACK) !== id) return;
      if (pack) {
        const on = onScript(pack, get().tree.script);
        set({ pack: on, at: atOf(on), packState: 'ready' });
      } else set({ packState: 'missing' });
    });
  };
  const show = (id: string) => {
    const scenario = get().scenarios[id];
    if (!scenario) return;
    set({ currentId: id, tree: scenario.tree, selected: null, inserting: false, refusal: null });
    draw();
  };
  const namesIn = (folder: string | null): string[] => [
    ...filesIn(get().library, get().scenarios, folder).map((scenario) => scenario.name),
    ...foldersIn(get().library, folder).map((other) => other.name),
  ];
  const made = (id: string, pack: string, folder: string | null, script: ScriptChoice | null) => {
    const scenario = newScenario(id, freeName('Scenario', namesIn(folder)), pack, script);
    set({
      scenarios: { ...get().scenarios, [id]: scenario },
      library: moveItems(get().library, [{ kind: 'file', id }], folder),
    });
    show(id);
  };

  return {
    ...first,
    tree: first.scenarios[first.currentId]!.tree,
    installed: loadInstalled(),
    pack: BLANK,
    packState: first.scenarios[first.currentId]!.pack === NO_PACK ? 'none' : 'reading',
    at: atOf(BLANK),
    selected: null,
    inserting: false,
    setInserting: (inserting) => set({ inserting }),
    setScript: (script) => {
      change((tree) => ({ ...tree, script }));
      // The jinxes in force are the script's (J2): the scenario is read again with them.
      draw();
    },
    refusal: null,
    play: (mutation) => {
      const s = get(),
        refusal = apply(s.at(s.tree, s.tree.cursor), mutation, s.pack).refused;
      set({ refusal });
      if (refusal === null) change((tree) => (s.inserting ? insert : play)(tree, mutation));
      return refusal === null;
    },
    answer: (key, value) => {
      const s = get(),
        next = answer(s.tree, key, value),
        refusal = next === s.tree ? null : s.at(next, next.cursor).refused;
      set({ refusal });
      if (refusal === null) change(() => next);
      return refusal === null;
    },
    move: (how) =>
      change((tree) =>
        how === 'undo' ? undo(tree) : how === 'redo' ? redo(tree) : sibling(tree, how === 'next' ? 1 : -1),
      ),
    goto: (id) => {
      set({ refusal: null });
      change((tree) => goto(tree, id));
    },
    prune: (id) => change((tree) => prune(tree, id)),
    tag: (id, text) => change((tree) => tag(tree, id, text)),
    select: (selected) => set({ selected }),

    create: (folder = null) => {
      const id = newId(),
        now = get().scenarios[get().currentId];
      // Another of the same: the rulepack the open one is played with (or the first there is), on its script.
      made(
        id,
        now && now.pack !== NO_PACK ? now.pack : (get().installed[0]?.id ?? NO_PACK),
        folder,
        now?.tree.script ?? null,
      );
      return id;
    },
    open: (id) => {
      if (id !== get().currentId) show(id);
    },
    rename: (id, name) => {
      const scenario = get().scenarios[id];
      if (scenario) set({ scenarios: { ...get().scenarios, [id]: { ...scenario, name } } });
    },
    addFolder: (parent) => {
      const id = newId();
      set({ library: addFolder(get().library, id, freeName('New folder', namesIn(parent)), parent) });
      return id;
    },
    renameFolder: (id, name) => set({ library: renameFolder(get().library, id, name) }),
    moveItems: (items, to) => set({ library: moveItems(get().library, items, to) }),
    reorder: (ids, to, before, sort) =>
      set({ library: reorderFiles(get().library, get().scenarios, ids, to, before, sort) }),
    lockOrder: (sort) => set({ library: lockOrder(get().library, get().scenarios, sort) }),
    copy: (items, to) => {
      const { scenarios, library } = get(),
        before = new Set(Object.keys(library.folders)),
        copied = copyItems(library, scenarios, items, to, newId);
      set({
        scenarios: { ...scenarios, ...Object.fromEntries(copied.files.map((scenario) => [scenario.id, scenario])) },
        library: copied.library,
      });
      return [
        ...foldersIn(copied.library, to)
          .filter((folder) => !before.has(folder.id))
          .map((folder): Item => ({ kind: 'folder', id: folder.id })),
        ...copied.files
          .filter((scenario) => (copied.library.places[scenario.id] ?? null) === to)
          .map((scenario): Item => ({ kind: 'file', id: scenario.id })),
      ];
    },
    removeItems: (items) => {
      const removed = removeItems(get().library, Object.keys(get().scenarios), items),
        scenarios = { ...get().scenarios },
        was = scenarios[get().currentId];
      for (const id of removed.files) delete scenarios[id];
      if (Object.keys(scenarios).length === 0) {
        const fresh = newScenario(newId(), 'Scenario', was?.pack ?? NO_PACK, was?.tree.script ?? null);
        scenarios[fresh.id] = fresh;
      }
      set({ scenarios, library: removed.library });
      if (!scenarios[get().currentId]) show(Object.values(scenarios).sort((a, b) => b.updatedAt - a.updatedAt)[0]!.id);
    },
    importInto: (raw, to) => {
      const incoming = readScenarios(raw, newId);
      if (!incoming) return null;
      const { scenarios, library } = get(),
        placed = placeImport(library, Object.keys(scenarios), incoming, to, newId);
      set({
        scenarios: { ...scenarios, ...Object.fromEntries(placed.files.map((scenario) => [scenario.id, scenario])) },
        library: placed.library,
      });
      return countIncoming(incoming);
    },

    install: async (pack, beside = false) => {
      if (beside && get().installed.some((info) => info.id === pack.id)) return;
      read.set(pack.id, pack);
      set({ installed: [...get().installed.filter((info) => info.id !== pack.id), infoOf(pack)] });
      const scenario = get().scenarios[get().currentId];
      if (scenario?.pack === NO_PACK)
        set({ scenarios: { ...get().scenarios, [scenario.id]: { ...scenario, pack: pack.id } } });
      if (scenario && (scenario.pack === NO_PACK || scenario.pack === pack.id)) draw();
      await keepPack(pack);
    },
    removePack: async (id) => {
      read.delete(id);
      set({ installed: get().installed.filter((info) => info.id !== id) });
      // Said at once and not by reading: a read begun now would find the pack still in storage, and
      // the scenario would go on being drawn with a pack that is gone.
      if (get().scenarios[get().currentId]?.pack === id) set({ pack: BLANK, at: atOf(BLANK), packState: 'missing' });
      await dropPack(id);
    },
    playWith: async (id) => {
      // A scenario waiting for this very pack reads it again.
      if (get().scenarios[get().currentId]?.pack === id) return get().packState === 'ready' ? undefined : draw();
      if (!(await kept(id))) return;
      const scenario = get().scenarios[get().currentId];
      if (!scenario) return;
      if (Object.keys(scenario.tree.nodes).length > 1)
        return made(newId(), id, get().library.places[scenario.id] ?? null, null);
      // The script it was on is another pack's.
      const tree = emptyTree();
      set({ tree, scenarios: { ...get().scenarios, [scenario.id]: { ...scenario, pack: id, tree } } });
      draw();
    },
    redraw: draw,
  };
});

let last: Kept | null = null,
  packs: PackInfo[] | null = null;
useStore.subscribe((s) => {
  try {
    if (!last || s.scenarios !== last.scenarios || s.currentId !== last.currentId || s.library !== last.library) {
      last = { scenarios: s.scenarios, currentId: s.currentId, library: s.library };
      localStorage.setItem(KEY, JSON.stringify(last));
    }
    if (s.installed !== packs) localStorage.setItem(PACKS_KEY, JSON.stringify((packs = s.installed)));
  } catch {
    /* storage full or shut: the session still works */
  }
});

// The rulepack an older build kept as the only one is kept under its id from now on, and the one
// scenario there was then is played with it. With none, that scenario was of the pack the app used
// to carry, which it no longer does: it says so, and is there to be deleted.
void olderPack()
  .then(async (pack) => {
    const { scenarios, currentId, install } = useStore.getState();
    if (pack) return install(pack);
    const scenario = scenarios[currentId];
    if (older && scenario?.pack === NO_PACK)
      useStore.setState({ scenarios: { ...scenarios, [currentId]: { ...scenario, pack: 'starter' } } });
  })
  .catch(() => undefined)
  .finally(() => useStore.getState().redraw());
