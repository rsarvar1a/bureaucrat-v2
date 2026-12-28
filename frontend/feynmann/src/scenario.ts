// A scenario as something kept: the game tree with a name, two dates and the rulepack it is played
// with. The script it is on is part of its tree. Scenarios are kept in folders, as the grimoire keeps
// its games (`shared/library`), and leave the browser as files: one scenario, or a folder with all
// that is in it. Pure.

import { bundleFile, readImport, type Bundle, type Incoming, type Shape } from '@shared/library/library';
import { emptyTree, reviveTree, type ScriptChoice, type Tree } from './engine/tree';
import { NO_PACK, type PackInfo } from './pack/types';

export type Scenario = {
  id: string;
  name: string;
  createdAt: number;
  updatedAt: number;
  /** The rulepack it is played with, by id; `NO_PACK` until one is chosen. */
  pack: string;
  tree: Tree;
};

export const newScenario = (
  id: string,
  name: string,
  pack: string,
  script: ScriptChoice | null = null,
  now = Date.now(),
): Scenario => ({
  id,
  name,
  createdAt: now,
  updatedAt: now,
  pack,
  tree: { ...emptyTree(), ...(script ? { script } : {}) },
});

/** How many states it holds beyond the empty table, over every variation. */
export const stepsOf = (scenario: Scenario): number => Object.keys(scenario.tree.nodes).length - 1;
/** How many ways it ends: its variations. */
export const endsOf = (scenario: Scenario): number =>
  Object.values(scenario.tree.nodes).filter((node) => node.children.length === 0).length;

/** What its script is called, from the list of rulepacks alone. */
export const scriptLabel = (scenario: Scenario, info: PackInfo | undefined): string => {
  const script = scenario.tree.script;
  if (script?.kind === 'edition') return info?.scripts.find((s) => s.id === script.edition)?.name ?? 'Every character';
  if (script?.kind === 'custom') {
    const meta = script.raw.find(
      (entry): entry is { id: '_meta'; name?: unknown } =>
        !!entry && typeof entry === 'object' && (entry as { id?: unknown }).id === '_meta',
    );
    return typeof meta?.name === 'string' && meta.name ? meta.name : 'Custom script';
  }
  return 'Every character';
};

/**
 * A scenario read from storage or from a file. One saved before scenarios had names (a tree and the
 * id of its pack) is read too. Null if it is not one.
 */
export const reviveScenario = (raw: unknown, makeId: () => string, now = Date.now()): Scenario | null => {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const given = raw as Record<string, unknown>;
  if (given['format'] !== undefined && given['format'] !== 'feynmann.scenario') return null;
  const tree = reviveTree(given['tree']);
  if (!tree) return null;
  const text = (value: unknown) => (typeof value === 'string' && value.trim() ? value.trim() : null),
    date = (value: unknown) => (typeof value === 'number' && Number.isFinite(value) ? value : now);
  return {
    id: text(given['id']) ?? makeId(),
    name: (text(given['name']) ?? 'Scenario').slice(0, 120),
    createdAt: date(given['createdAt']),
    updatedAt: date(given['updatedAt']),
    pack: typeof given['pack'] === 'string' ? given['pack'] : NO_PACK,
    tree,
  };
};

/** A scenario as its file. */
export const scenarioFile = (scenario: Scenario): Record<string, unknown> => ({
  format: 'feynmann.scenario',
  version: 1,
  ...scenario,
});

const SCENARIOS: Shape = { format: 'feynmann.folder', holds: 'scenarios' };
/** A folder of scenarios as its file, all the way down. */
export const folderFile = (bundle: Bundle<Scenario>): Record<string, unknown> =>
  bundleFile(SCENARIOS, bundle, scenarioFile);

/** Reads whatever was exported from here: a scenario, a folder, or a list of either. Null if it holds neither. */
export const readScenarios = (raw: unknown, makeId: () => string, now = Date.now()): Incoming<Scenario> | null =>
  readImport(SCENARIOS, raw, (one) => reviveScenario(one, makeId, now));

/** The rulepacks a file carries with its scenarios, as they came: under `packs`, to be read by `revivePack`. */
export const carriedPacks = (raw: unknown): unknown[] => {
  if (!raw || typeof raw !== 'object') return [];
  const packs = (raw as { packs?: unknown }).packs;
  return Array.isArray(packs) ? packs : [];
};
