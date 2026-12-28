// The game tree: every state is a node reached by one mutation from its parent. Undo and redo move
// along a line; a different mutation at a node that already has a child starts a variation.

import { apply } from './mutate';
import { emptyWorld, type Answers, type Mutation, type World } from './types';
import type { Rulepack } from '../pack/types';

export type Node = {
  id: string;
  parent: string | null;
  mutation: Mutation | null;
  children: string[];
  /** the child redo goes to */ main: string | null;
  /** A few words the user has put on this state, which name the variation it begins. */
  tag?: string;
};
/** The script a scenario is played on: one of the rulepack's own by id, or a script file as its JSON. */
export type ScriptChoice = { kind: 'edition'; edition: string } | { kind: 'custom'; raw: unknown[] };
export type Tree = {
  version: 2;
  nodes: Record<string, Node>;
  root: string;
  cursor: string;
  serial: number;
  /** None: every character of the rulepack. */
  script?: ScriptChoice | null;
};

export const emptyTree = (): Tree => ({
  version: 2,
  nodes: { n0: { id: 'n0', parent: null, mutation: null, children: [], main: null } },
  root: 'n0',
  cursor: 'n0',
  serial: 0,
});

/**
 * A tree read back from storage or from a file: every node named as it is kept, joined to a parent
 * and children that are there, with a start and a cursor. Null if it is not one.
 */
export const reviveTree = (raw: unknown): Tree | null => {
  if (!raw || typeof raw !== 'object') return null;
  const given = raw as Partial<Tree>;
  if (given.version !== 2 || !given.nodes || typeof given.nodes !== 'object') return null;
  if (typeof given.root !== 'string' || typeof given.cursor !== 'string') return null;
  const nodes: Record<string, Node> = {};
  let highest = 0;
  for (const [id, value] of Object.entries(given.nodes)) {
    const node = value as Partial<Node> | null;
    if (!node || typeof node !== 'object' || node.id !== id) return null;
    if (node.parent !== null && typeof node.parent !== 'string') return null;
    if (!Array.isArray(node.children) || node.children.some((child) => typeof child !== 'string')) return null;
    const mutation = node.mutation ?? null;
    if (mutation !== null && (typeof mutation !== 'object' || typeof mutation.type !== 'string')) return null;
    nodes[id] = {
      id,
      parent: node.parent,
      mutation,
      children: [...node.children],
      main: typeof node.main === 'string' && node.children.includes(node.main) ? node.main : (node.children[0] ?? null),
      ...(typeof node.tag === 'string' && node.tag ? { tag: node.tag } : {}),
    };
    highest = Math.max(highest, Number(/^n(\d+)$/.exec(id)?.[1] ?? 0));
  }
  for (const node of Object.values(nodes)) {
    if (node.parent !== null && !nodes[node.parent]?.children.includes(node.id)) return null;
    if (node.children.some((child) => nodes[child]?.parent !== node.id)) return null;
    if ((node.mutation === null) !== (node.parent === null)) return null;
  }
  if (!nodes[given.root] || nodes[given.root]!.parent !== null || !nodes[given.cursor]) return null;
  const script = given.script as ScriptChoice | null | undefined,
    kept =
      script?.kind === 'edition' && typeof script.edition === 'string'
        ? script
        : script?.kind === 'custom' && Array.isArray(script.raw)
          ? script
          : null;
  return {
    version: 2,
    nodes,
    root: given.root,
    cursor: given.cursor,
    // New nodes are named by counting on, so the count is never behind a name already taken.
    serial: Math.max(typeof given.serial === 'number' ? given.serial : 0, highest),
    ...(kept ? { script: kept } : {}),
  };
};

const same = (a: Mutation | null, b: Mutation) => JSON.stringify(a) === JSON.stringify(b);
const withNode = (tree: Tree, node: Node): Tree => ({ ...tree, nodes: { ...tree.nodes, [node.id]: node } });

/** Makes a mutation at the cursor. An identical child is revisited; otherwise a new one is added and becomes the main line here. */
export const play = (tree: Tree, mutation: Mutation): Tree => {
  const at = tree.nodes[tree.cursor]!,
    existing = at.children.find((id) => same(tree.nodes[id]!.mutation, mutation));
  if (existing) return { ...withNode(tree, { ...at, main: existing }), cursor: existing };
  const id = 'n' + (tree.serial + 1);
  const next: Tree = withNode(withNode(tree, { ...at, children: [...at.children, id], main: id }), {
    id,
    parent: at.id,
    mutation,
    children: [],
    main: null,
  });
  return { ...next, cursor: id, serial: tree.serial + 1 };
};

/**
 * Puts a mutation between the cursor and what follows it on the main line, which is how the steps
 * leading up to a later state are filled in. What follows keeps its node, and so the names of
 * everything it made (they are stamped with the node, not counted), and is replayed on the new step.
 */
export const insert = (tree: Tree, mutation: Mutation): Tree => {
  const at = tree.nodes[tree.cursor]!,
    after = at.main;
  if (!after) return play(tree, mutation);
  const id = 'n' + (tree.serial + 1);
  let next = withNode(tree, { ...at, children: at.children.map((c) => (c === after ? id : c)), main: id });
  next = withNode(next, { id, parent: at.id, mutation, children: [after], main: after });
  next = withNode(next, { ...next.nodes[after]!, parent: id });
  return { ...next, cursor: id, serial: tree.serial + 1 };
};

/**
 * Adds a step after any node without going there: a proposal. An identical child is reused. It
 * becomes the way redo goes only where nothing else followed, so what was the main line stays it.
 */
export const graft = (tree: Tree, parent: string, mutation: Mutation): { tree: Tree; id: string } => {
  const at = tree.nodes[parent]!,
    existing = at.children.find((id) => same(tree.nodes[id]!.mutation, mutation));
  if (existing) return { tree, id: existing };
  const id = 'n' + (tree.serial + 1);
  const next = withNode(withNode(tree, { ...at, children: [...at.children, id], main: at.main ?? id }), {
    id,
    parent,
    mutation,
    children: [],
    main: null,
  });
  return { tree: { ...next, serial: tree.serial + 1 }, id };
};

/**
 * A choice of the Storyteller's inside the step at the cursor. The first answer is put on the step
 * itself, and what followed it is replayed; a different answer later is a variation beside it.
 */
export const answer = (tree: Tree, key: string, value: Answers[string]): Tree => {
  const node = tree.nodes[tree.cursor]!;
  if (!node.parent || !node.mutation) return tree;
  const mutation: Mutation = { ...node.mutation, answers: { ...node.mutation.answers, [key]: value } };
  if (node.mutation.answers?.[key] === undefined) return withNode(tree, { ...node, mutation });
  const grafted = graft(tree, node.parent, mutation);
  return goto(grafted.tree, grafted.id);
};

/** Puts a few words on a state, or with none takes them off. */
export const tag = (tree: Tree, id: string, text: string): Tree => {
  const node = tree.nodes[id];
  if (!node) return tree;
  const next = { ...node },
    words = text.trim().slice(0, 80);
  if (words) next.tag = words;
  else delete next.tag;
  return withNode(tree, next);
};

/** How many steps from the start a state is. */
export const stepOf = (tree: Tree, id: string): number => {
  let n = 0;
  for (let at = tree.nodes[id]?.parent ?? null; at; at = tree.nodes[at]!.parent) n++;
  return n;
};

/**
 * The tree as a directory of decisions. A run is the states that follow one another with nothing
 * to choose; where one of them has several children, each is a way on from it, a folder holding
 * its own run and, at the end of that, the ways on from there. So a state sits as many folders
 * deep as there were decisions on the way to it.
 */
export type Run = { steps: string[]; ways: Way[] };
export type Way = { id: string; size: number; run: Run };
export const outline = (tree: Tree, from: string = tree.root): Run => {
  const steps = [from];
  let at = tree.nodes[from]!;
  while (at.children.length === 1) {
    at = tree.nodes[at.children[0]!]!;
    steps.push(at.id);
  }
  // The way redo goes is listed first, as the line that is being followed.
  const order = [...at.children].sort((a, b) => Number(b === at.main) - Number(a === at.main));
  const ways = order.map((id) => {
    const run = outline(tree, id);
    return { id, run, size: run.steps.length + run.ways.reduce((n, w) => n + w.size, 0) };
  });
  return { steps, ways };
};

/** The decisions on the way to the cursor: the first state of each way taken, outermost first. */
export const decisions = (tree: Tree): string[] => {
  const taken: string[] = [];
  for (let at: string | null = tree.cursor; at; at = tree.nodes[at]!.parent) {
    const parent = tree.nodes[at]!.parent;
    if (parent && tree.nodes[parent]!.children.length > 1) taken.unshift(at);
  }
  return taken;
};

export const undo = (tree: Tree): Tree => {
  const parent = tree.nodes[tree.cursor]!.parent;
  return parent ? { ...tree, cursor: parent } : tree;
};
export const redo = (tree: Tree): Tree => {
  const main = tree.nodes[tree.cursor]!.main;
  return main ? { ...tree, cursor: main } : tree;
};

/** Goes to a node, making the way to it the main line, so redo retraces it. */
export const goto = (tree: Tree, id: string): Tree => {
  if (!tree.nodes[id]) return tree;
  let next = { ...tree, cursor: id },
    child = id,
    parent = tree.nodes[id]!.parent;
  while (parent) {
    next = withNode(next, { ...next.nodes[parent]!, main: child });
    child = parent;
    parent = next.nodes[parent]!.parent;
  }
  return next;
};

/** Switches to the next or previous variation: a sibling of the cursor. */
export const sibling = (tree: Tree, step: 1 | -1): Tree => {
  const at = tree.nodes[tree.cursor]!,
    parent = at.parent ? tree.nodes[at.parent]! : null;
  if (!parent || parent.children.length < 2) return tree;
  const to =
    parent.children[(parent.children.indexOf(at.id) + step + parent.children.length) % parent.children.length]!;
  return goto(tree, to);
};

/** Removes a node and everything after it. The root stays. */
export const prune = (tree: Tree, id: string): Tree => {
  const node = tree.nodes[id];
  if (!node || !node.parent) return tree;
  const doomed = new Set<string>(),
    stack = [id];
  while (stack.length > 0) {
    const at = stack.pop()!;
    doomed.add(at);
    stack.push(...tree.nodes[at]!.children);
  }
  const nodes = Object.fromEntries(Object.entries(tree.nodes).filter(([key]) => !doomed.has(key)));
  const parent = nodes[node.parent]!,
    children = parent.children.filter((c) => c !== id);
  nodes[parent.id] = { ...parent, children, main: parent.main === id ? (children[0] ?? null) : parent.main };
  return { ...tree, nodes, cursor: doomed.has(tree.cursor) ? parent.id : tree.cursor };
};

/** The line through the cursor: from the root to it, then on along the main children. */
export const line = (tree: Tree): string[] => {
  const back: string[] = [];
  for (let at: string | null = tree.cursor; at; at = tree.nodes[at]!.parent) back.unshift(at);
  for (let at = tree.nodes[tree.cursor]!.main; at; at = tree.nodes[at]!.main) back.push(at);
  return back;
};

/** The world at each node, replayed from the root and remembered per pack. */
export const worlds = (pack: Rulepack) => {
  const start = emptyWorld(),
    seen = new WeakMap<World, Map<string, World>>();
  const at = (tree: Tree, id: string): World => {
    const node = tree.nodes[id]!;
    if (!node.parent || !node.mutation) return start;
    const from = at(tree, node.parent),
      key = id + JSON.stringify(node.mutation);
    let after = seen.get(from);
    if (!after) {
      after = new Map();
      seen.set(from, after);
    }
    let world = after.get(key);
    if (!world) {
      world = apply(from, node.mutation, pack, id);
      after.set(key, world);
    }
    return world;
  };
  return at;
};
