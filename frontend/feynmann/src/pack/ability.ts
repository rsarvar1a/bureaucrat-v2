// What an ability does, as data: the part of a rulepack the engine acts on. It says what the theory's
// table of roles says (docs/causal/theory.md, section 9) in a closed vocabulary: when a part of an
// ability comes up, what is chosen, under what condition it acts, and what that does to the state.
// Nothing here is code, so a pack stays a JSON file. An ability that needs a word this file lacks
// says so in a `note`, and the engine does nothing for that part.

import type { Binding, Until } from '../engine/types';

/** A description a player or a character may fit. Every key given must hold. */
export type Kind = { type?: string; character?: string; alignment?: string; alive?: boolean };

/**
 * Who a part speaks of.
 * - `holder`: the player holding this instance.
 * - `it`: the candidate, inside a test that is asked of each player in turn (`each`, `among`, `where`, a look back).
 * - `chosen`: the first player chosen in this part; `{ chosen: n }` the one chosen at place n.
 * - `subject`, `actor`: of the event that opened a trigger. Who died, was killed, was nominated or was
 *   chosen is its subject; who nominated, chose, or holds the ability that killed is its actor.
 * - `marked`: the players under a live field of that name (a reminder on the table) of this instance, or
 *   of the delegates made of it, or of the ability it is a delegate of (theory A13).
 * - `picked`: the player last chosen in the named part of this instance, by the record, whether or
 *   not the ability was working then (theory P1).
 * - `holding`: every player who registers as that character.
 * - `last`: whom the most recent matching entry of the record is of.
 * - `each`: every player the test holds of.
 * - `neighbours`: the nearest player on each side of someone that the test holds of.
 */
export type Who =
  | 'holder'
  | 'it'
  | 'chosen'
  | 'subject'
  | 'actor'
  | { chosen: number }
  | { marked: string }
  | { picked: string }
  | { holding: What }
  | { last: Look }
  | { each: Test }
  | { neighbours: { of: Who; where?: Test } };

/** What kills: the day (`execution`, `exile`), this instance (`own`), or an ability fitting a description. */
export type Cause = 'execution' | 'exile' | 'own' | { ability: Kind };

/**
 * A look back at the record (theory D6). The players in it are tested as they were when it happened.
 * `whom` is who died, was executed, was nominated or was chosen; `by` is who nominated, voted or
 * chose, and for an execution whoever nominated the executed player.
 */
export type Look = {
  event: 'died' | 'executed' | 'nominated' | 'voted' | 'chose';
  whom?: Test;
  by?: Test;
  cause?: Cause;
  /** For `chose`: the part of this instance the choice was made in. */
  part?: string;
  since: 'today' | 'tonight' | 'ever';
};

/**
 * A condition. `is` reads the truth; `registers` reads how a player appears to this ability (theory
 * G2), which is the Storyteller's choice where a permission to misregister is in force, and so a
 * branch. Both are of `it` unless `of` says otherwise. `same` holds when the first is the second, or
 * one of them where the second names several. A test of nobody is false.
 */
export type Test =
  | { all: Test[] }
  | { any: Test[] }
  | { not: Test }
  | { is: Kind; of?: Who }
  | { registers: Kind; of?: Who }
  | { same: [Who, Who] }
  | { droisoned: Who }
  /** The Storyteller holds that character's ability (A14). */
  | { held: string }
  /** The last call of this ability was of that part, and nobody was chosen at it: "if your last choice was no-one". */
  | { declined: string }
  /** What is named is that character: the one chosen, noted or selected. */
  | { names: What; as: string }
  /** The player is under a field in force that another ability made: a reminder of that character's, of that kind or name. */
  | { under: Mark; of?: Who }
  /** How many players the test holds of. */
  | { count: Test; min?: number; max?: number }
  | { recorded: Look }
  /** The player is mad about being this (theory D9): a mark the Storyteller keeps by hand. */
  | { mad: Who; about?: Kind }
  /** How many days have begun since this instance was created; of the game, for one the Storyteller holds (A14). */
  | { days: number }
  | { phase: 'night' | 'day' };

/** A field as another ability reads it: whose ability made it, of what kind, by what name. Every key given must hold. */
export type Mark = { character?: string; kind?: FieldKind; name?: string };

/** The event a trigger is opened by (theory P9). A kill is an attempt nothing stopped (K4); a death is a death. */
export type Opening =
  | { event: 'dies'; whom: Test; cause?: Cause }
  | { event: 'killed'; whom: Test; cause?: Cause }
  | { event: 'nominates'; by?: Test; whom?: Test }
  /** A player woken to use their own ability chooses someone; `first` keeps it to the first such choice each night. */
  | { event: 'chooses'; whom: Test; first?: boolean }
  /** The holder learns they are dead (V6); the ability works when dead for what follows (V5). */
  | { event: 'learnsDead' };

/**
 * When a part comes up.
 * - `creation`: once, where the step that made the instance comes to rest (`onInstantiation`; E2, P2).
 * - `night`, `day`: a call, at the ability's place on the sheet or when its holder uses it by day,
 *   judged at the tick before (P2, P12).
 * - `trigger`: at its event, judged on the copy of the round the event is in (P10, P14).
 * - `rest`: a standing clause. It gives its effects wherever a step comes to rest with the ability
 *   functional and the condition holding, at most once a step (E2, L46, L47).
 * - `standing`: its fields stand while the instance is instantiated, and whom they are on is worked
 *   out afresh at every settling (T5).
 * - `may`: a permission of the Storyteller's. Using it is a happening of its own (E2).
 */
export type When =
  | { kind: 'creation' }
  | { kind: 'night'; nights?: 'first' | 'later' }
  | { kind: 'day' }
  | { kind: 'trigger'; on: Opening }
  | { kind: 'rest'; while: Test }
  | { kind: 'standing' }
  /** A permission: used when the Storyteller says. `nights`: at night only, and on those nights. */
  | { kind: 'may'; while?: Test; nights?: 'first' | 'later' };

/** A choice made as the part runs. It is protocol: made and recorded whether or not the ability works (P1). */
export type Choice = {
  by: 'holder' | 'storyteller';
  of: 'player' | 'character';
  /** For a player: whom it may be (`it` is the candidate). For a character: what it may be. */
  among?: Test;
  from?: Kind & { inPlay?: boolean };
  /** It may be declined: what follows from it then does not happen. */
  optional?: boolean;
  /**
   * It may be a player chosen at another place of the same call. Without it the players chosen at one
   * call are different players (P16): "choose 3 players" is three of them.
   */
  again?: boolean;
};

/** A character named by a part: one chosen, a player's own, or one of the Storyteller's choosing. */
export type What =
  | 'chosen'
  | { chosen: number }
  | { of: Who }
  | { pick: Kind & { inPlay?: boolean } }
  | { character: string }
  /** The character a live mark of that name notes, read as `marked` is (A12, A13). */
  | { noted: string }
  /** The character last chosen in the named part of this instance, by the record (as `picked` is, of players). */
  | { named: string }
  /** The first of these that names a character. */
  | { first: What[] }
  /** That character while the test holds, and none otherwise. */
  | { if: Test; what: What };
/** A side: an alignment of the pack, a player's, or the one a player is not on. */
export type Side = string | { of: Who } | { against: Who };

/**
 * `mark` does nothing by itself: it is a reminder, made only if the ability worked and live like any
 * field, that other parts read with `marked` (theory A12). Any field may carry a `name` and be read
 * the same way.
 */
export type FieldKind = 'droison' | 'protected' | 'mayPrevent' | 'voteWeight' | 'mayRegister' | 'noAbility' | 'mark';

/** What a part does when it runs with its ability functional (theory P3). */
export type Effect =
  | {
      do: 'field';
      kind: FieldKind;
      on: Who;
      until?: Until | null;
      /** One field on everyone named, in force or not as a whole (A8). Otherwise one field each. */
      together?: boolean;
      /** Whom it is on follows the description afterwards (T5). Always so in a standing part. */
      follows?: boolean;
      name?: string;
      /** `protected`, `mayPrevent`: what it stops. None given, everything. */
      against?: Cause[];
      /** `voteWeight`: what the vote counts for. */
      weight?: number;
      /** `mayRegister`: what the player may appear as. */
      as?: Kind[];
      /** `mark`: a character the reminder notes (the one a player was shown), read with `noted`. None named, no mark. */
      notes?: What;
      /** The field has no source, and so outlasts the ability that made it (the Snake Charmer's poison, the Banshee's votes). */
      unsourced?: boolean;
    }
  /** An attempt on a life (K1). `overrides` passes protection and replacement, settled at the choice (K2, K7). */
  | { do: 'kill'; on: Who; overrides?: boolean }
  /** In a part opened by a kill: what stands in its place (K4). `seemDead` leaves the holder alive and registering as dead (G7). */
  | { do: 'answer'; with: 'nothing' | 'seemDead' | { kill: Who } }
  /** `day`: the day's execution, at the boundary, nominations closing at once (D4, D4a). `further`: one beyond it (D4b). */
  | { do: 'execute'; on: Who; as: 'day' | 'further' }
  /** The holder may nominate once more after the day's execution (D4c). */
  | { do: 'nominateAgain' }
  | { do: 'change'; on: Who; to: What }
  | { do: 'turn'; on: Who; to: Side }
  | { do: 'revive'; on: Who }
  /** A dead player who has used their vote has it again (V4). */
  | { do: 'restoreVote'; on: Who }
  /**
   * The holder gains an ability (R4). Made while not functional, it leaves a phantom that lapses (P3).
   * `by`: the Storyteller gains it and not the holder (A14, R62: the Plague Doctor's gift).
   */
  | { do: 'gain'; ability: What; binding: Binding; by?: 'storyteller' }
  /**
   * A standing grant (P5): owed until the granter first functions at rest. `to` a description follows
   * whoever fits it (P5a); `again` is owed anew when the granted instance is gone (P5d).
   */
  | {
      do: 'grant';
      to: Who | { the: Kind };
      ability: What;
      binding: Binding;
      ignoresOwnDroison?: boolean;
      again?: boolean;
    }
  /** The holder believes they have an ability they do not: a phantom that does not lapse (Y1, Y5). */
  | { do: 'believe'; ability: What }
  /** The ability is lost for good. */
  | { do: 'lose' }
  /** Ends this instance's fields, of one name or all. */
  | { do: 'endFields'; name?: string }
  | { do: 'win'; side: Side }
  /** Whoever would win loses, and the other way (the win conditions read it). */
  | { do: 'swapWin' }
  /**
   * In a standing part: while the ability functions and the part's condition holds, that side does not
   * win by the pack's conditions (the win conditions read it). A win an ability gives is not held.
   */
  | { do: 'holdWin'; side: Side }
  /** The Storyteller chooses one of these (E6): each is a branch. */
  | { do: 'either'; options: Effect[][] }
  /** These effects where the test holds, read as the part's own condition is, and those otherwise. */
  | { do: 'when'; if: Test; then: Effect[]; else?: Effect[] }
  | { do: 'note'; text: string };

export type Part = {
  id: string;
  /** How the part reads in a list of what a player may do: "poisons", "kills". */
  label?: string;
  when: When;
  /** Spent when it runs, working or not (P1, L11). Declining an optional first choice is not running it. */
  once?: boolean;
  /** Run this many times at one call, each a step judged when it is taken (P13). */
  times?: number;
  choose?: Choice[];
  /** Judged with the effects: they happen only if it holds. */
  if?: Test;
  effects?: Effect[];
  /** What the part does that this vocabulary cannot say: what the holder is told, a setup change. */
  note?: string;
};

/**
 * A delegate (theory A13): a part of a compound ability that is an ability in its own right, held by
 * the same player. It is made where the step that made its ability comes to rest, and only if the
 * ability functions there; it then lasts as long as the ability does, working or not, and its
 * holder's droison does not stop it (semi-bound, `ignoresOwnDroison`). So a reminder it places is
 * placed whether or not the ability is working when its place on the sheet comes, and an ability
 * that was not working when it was made never has one. Its marks and the ability's are read by the
 * parts of either (`marked`, `noted`).
 */
export type Delegate = { id: string; label?: string; parts: Part[] };

/** How the game ends: read when a step ends (theory W). The first that holds decides. */
export type Win = { side: string; when: Test };

/**
 * What a jinx changes in an ability that is not the Storyteller's (theory J3): one part of that
 * character's ability, by id. `unless`: the part does nothing while the test holds, read as the part's
 * own condition is (`holder` is whoever holds the altered ability). `with`: the part is replaced by
 * this one, or, with no `part` named, the ability has this part more (the same part from several
 * jinxes, once). `instead`: where its test holds the part gives these effects and not its own.
 * None of them: the part is gone.
 */
export type Alteration = {
  character: string;
  part?: string;
  unless?: Test;
  with?: Part;
  instead?: { if: Test; effects: Effect[] };
};
/**
 * A jinx (theory J): a rule about two characters that the Storyteller holds, so that it is in force
 * whether or not either ability works, and needs nothing on the table to be so. `parts` are what the
 * Storyteller holds for it, an instance of its own made once both characters have been in play;
 * `alters` is laid over the abilities it names wherever they are. Its words stay with its characters.
 */
export type Jinx = { id: string; characters: [string, string]; parts?: Part[]; alters?: Alteration[] };

// Reading parts out of a file someone chose. A part is kept whole or dropped: one that says something
// this vocabulary lacks (an unknown key, verb or value) would be acted on wrongly if read in part.

type Bag = Record<string, unknown>;
const bag = (v: unknown): v is Bag => typeof v === 'object' && v !== null && !Array.isArray(v);
const text = (v: unknown): v is string => typeof v === 'string';
const count = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const flag = (v: unknown): v is boolean => typeof v === 'boolean';
const maybe = (v: unknown, ok: (x: unknown) => boolean): boolean => v === undefined || ok(v);
const every = (v: unknown, ok: (x: unknown) => boolean): boolean => Array.isArray(v) && v.every(ok);
const within = (v: Bag, keys: string[]): boolean => Object.keys(v).every((key) => keys.includes(key));
const oneOf =
  (...words: string[]) =>
  (v: unknown): boolean =>
    text(v) && words.includes(v);
/** The one key a tagged object is told apart by. */
const tagOf = (v: Bag, tags: string[]): string | undefined => tags.find((tag) => tag in v);

const FIELD_KINDS: FieldKind[] = [
  'droison',
  'protected',
  'mayPrevent',
  'voteWeight',
  'mayRegister',
  'noAbility',
  'mark',
];
const isBinding = oneOf('printed', 'bound', 'semi', 'unbound');
const isKind = (v: unknown, more: string[] = []): boolean =>
  bag(v) &&
  within(v, ['type', 'character', 'alignment', 'alive', ...more]) &&
  maybe(v['type'], text) &&
  maybe(v['character'], text) &&
  maybe(v['alignment'], text) &&
  maybe(v['alive'], flag) &&
  maybe(v['inPlay'], flag);
const isOffered = (v: unknown): boolean => isKind(v, ['inPlay']);
const isUntil = (v: unknown): boolean =>
  v === null ||
  (bag(v) && within(v, ['point', 'count']) && oneOf('dusk', 'day', 'night')(v['point']) && count(v['count']));
const isCause = (v: unknown): boolean =>
  oneOf('execution', 'exile', 'own')(v) || (bag(v) && within(v, ['ability']) && isKind(v['ability']));
const isLook = (v: unknown): boolean =>
  bag(v) &&
  within(v, ['event', 'whom', 'by', 'cause', 'part', 'since']) &&
  oneOf('died', 'executed', 'nominated', 'voted', 'chose')(v['event']) &&
  maybe(v['whom'], isTest) &&
  maybe(v['by'], isTest) &&
  maybe(v['cause'], isCause) &&
  maybe(v['part'], text) &&
  oneOf('today', 'tonight', 'ever')(v['since']);
const isWhat = (v: unknown): boolean => {
  if (v === 'chosen') return true;
  if (!bag(v)) return false;
  if ('if' in v) return within(v, ['if', 'what']) && isTest(v['if']) && isWhat(v['what']);
  if (Object.keys(v).length !== 1) return false;
  switch (tagOf(v, ['chosen', 'of', 'pick', 'character', 'noted', 'named', 'first'])) {
    case 'noted':
      return text(v['noted']);
    case 'named':
      return text(v['named']);
    case 'first':
      return every(v['first'], isWhat);
    case 'chosen':
      return count(v['chosen']);
    case 'of':
      return isWho(v['of']);
    case 'pick':
      return isOffered(v['pick']);
    case 'character':
      return text(v['character']);
    default:
      return false;
  }
};
const isWho = (v: unknown): boolean => {
  if (oneOf('holder', 'it', 'chosen', 'subject', 'actor')(v)) return true;
  if (!bag(v) || Object.keys(v).length !== 1) return false;
  switch (tagOf(v, ['chosen', 'marked', 'picked', 'holding', 'last', 'each', 'neighbours'])) {
    case 'chosen':
      return count(v['chosen']);
    case 'marked':
      return text(v['marked']);
    case 'picked':
      return text(v['picked']);
    case 'holding':
      return isWhat(v['holding']);
    case 'last':
      return isLook(v['last']);
    case 'each':
      return isTest(v['each']);
    case 'neighbours': {
      const n = v['neighbours'];
      return bag(n) && within(n, ['of', 'where']) && isWho(n['of']) && maybe(n['where'], isTest);
    }
    default:
      return false;
  }
};
function isTest(v: unknown): boolean {
  if (!bag(v)) return false;
  switch (
    tagOf(v, [
      'all',
      'any',
      'not',
      'is',
      'registers',
      'same',
      'droisoned',
      'held',
      'declined',
      'names',
      'under',
      'count',
      'recorded',
      'mad',
      'days',
      'phase',
    ])
  ) {
    case 'under': {
      const mark = v['under'];
      return (
        within(v, ['under', 'of']) &&
        bag(mark) &&
        within(mark, ['character', 'kind', 'name']) &&
        maybe(mark['character'], text) &&
        maybe(mark['kind'], (kind) => FIELD_KINDS.some((known) => known === kind)) &&
        maybe(mark['name'], text) &&
        maybe(v['of'], isWho)
      );
    }
    case 'all':
      return within(v, ['all']) && every(v['all'], isTest);
    case 'any':
      return within(v, ['any']) && every(v['any'], isTest);
    case 'not':
      return within(v, ['not']) && isTest(v['not']);
    case 'is':
      return within(v, ['is', 'of']) && isKind(v['is']) && maybe(v['of'], isWho);
    case 'registers':
      return within(v, ['registers', 'of']) && isKind(v['registers']) && maybe(v['of'], isWho);
    case 'same':
      return within(v, ['same']) && every(v['same'], isWho) && (v['same'] as unknown[]).length === 2;
    case 'droisoned':
      return within(v, ['droisoned']) && isWho(v['droisoned']);
    case 'held':
      return within(v, ['held']) && text(v['held']);
    case 'declined':
      return within(v, ['declined']) && text(v['declined']);
    case 'names':
      return within(v, ['names', 'as']) && isWhat(v['names']) && text(v['as']);
    case 'count':
      return (
        within(v, ['count', 'min', 'max']) && isTest(v['count']) && maybe(v['min'], count) && maybe(v['max'], count)
      );
    case 'recorded':
      return within(v, ['recorded']) && isLook(v['recorded']);
    case 'mad':
      return within(v, ['mad', 'about']) && isWho(v['mad']) && maybe(v['about'], isKind);
    case 'days':
      return within(v, ['days']) && count(v['days']);
    case 'phase':
      return within(v, ['phase']) && oneOf('night', 'day')(v['phase']);
    default:
      return false;
  }
}
const isOpening = (v: unknown): boolean => {
  if (!bag(v)) return false;
  switch (v['event']) {
    case 'dies':
    case 'killed':
      return within(v, ['event', 'whom', 'cause']) && isTest(v['whom']) && maybe(v['cause'], isCause);
    case 'nominates':
      return within(v, ['event', 'by', 'whom']) && maybe(v['by'], isTest) && maybe(v['whom'], isTest);
    case 'chooses':
      return within(v, ['event', 'whom', 'first']) && isTest(v['whom']) && maybe(v['first'], flag);
    case 'learnsDead':
      return within(v, ['event']);
    default:
      return false;
  }
};
const isWhen = (v: unknown): boolean => {
  if (!bag(v)) return false;
  switch (v['kind']) {
    case 'creation':
    case 'day':
    case 'standing':
      return within(v, ['kind']);
    case 'night':
      return within(v, ['kind', 'nights']) && maybe(v['nights'], oneOf('first', 'later'));
    case 'trigger':
      return within(v, ['kind', 'on']) && isOpening(v['on']);
    case 'rest':
      return within(v, ['kind', 'while']) && isTest(v['while']);
    case 'may':
      return (
        within(v, ['kind', 'while', 'nights']) &&
        maybe(v['while'], isTest) &&
        maybe(v['nights'], oneOf('first', 'later'))
      );
    default:
      return false;
  }
};
const isChoice = (v: unknown): boolean =>
  bag(v) &&
  within(v, ['by', 'of', 'among', 'from', 'optional', 'again']) &&
  oneOf('holder', 'storyteller')(v['by']) &&
  oneOf('player', 'character')(v['of']) &&
  maybe(v['among'], isTest) &&
  maybe(v['from'], isOffered) &&
  maybe(v['optional'], flag) &&
  maybe(v['again'], flag);
const isSide = (v: unknown): boolean =>
  text(v) || (bag(v) && Object.keys(v).length === 1 && (isWho(v['of']) || isWho(v['against'])));
function isEffect(v: unknown): boolean {
  if (!bag(v)) return false;
  switch (v['do']) {
    case 'field':
      return (
        within(v, [
          'do',
          'kind',
          'on',
          'until',
          'together',
          'follows',
          'name',
          'against',
          'weight',
          'as',
          'notes',
          'unsourced',
        ]) &&
        text(v['kind']) &&
        FIELD_KINDS.some((kind) => kind === v['kind']) &&
        isWho(v['on']) &&
        maybe(v['until'], isUntil) &&
        maybe(v['together'], flag) &&
        maybe(v['follows'], flag) &&
        maybe(v['name'], text) &&
        maybe(v['against'], (list) => every(list, isCause)) &&
        maybe(v['weight'], count) &&
        maybe(v['as'], (list) => every(list, (kind) => isKind(kind))) &&
        maybe(v['notes'], isWhat) &&
        maybe(v['unsourced'], flag)
      );
    case 'kill':
      return within(v, ['do', 'on', 'overrides']) && isWho(v['on']) && maybe(v['overrides'], flag);
    case 'answer': {
      const w = v['with'];
      return (
        within(v, ['do', 'with']) &&
        (oneOf('nothing', 'seemDead')(w) || (bag(w) && within(w, ['kill']) && isWho(w['kill'])))
      );
    }
    case 'execute':
      return within(v, ['do', 'on', 'as']) && isWho(v['on']) && oneOf('day', 'further')(v['as']);
    case 'nominateAgain':
    case 'lose':
    case 'swapWin':
      return within(v, ['do']);
    case 'change':
      return within(v, ['do', 'on', 'to']) && isWho(v['on']) && isWhat(v['to']);
    case 'turn':
      return within(v, ['do', 'on', 'to']) && isWho(v['on']) && isSide(v['to']);
    case 'revive':
    case 'restoreVote':
      return within(v, ['do', 'on']) && isWho(v['on']);
    case 'gain':
      return (
        within(v, ['do', 'ability', 'binding', 'by']) &&
        isWhat(v['ability']) &&
        isBinding(v['binding']) &&
        maybe(v['by'], oneOf('storyteller'))
      );
    case 'grant': {
      const to = v['to'];
      return (
        within(v, ['do', 'to', 'ability', 'binding', 'ignoresOwnDroison', 'again']) &&
        (isWho(to) || (bag(to) && within(to, ['the']) && isKind(to['the']))) &&
        isWhat(v['ability']) &&
        isBinding(v['binding']) &&
        maybe(v['ignoresOwnDroison'], flag) &&
        maybe(v['again'], flag)
      );
    }
    case 'believe':
      return within(v, ['do', 'ability']) && isWhat(v['ability']);
    case 'endFields':
      return within(v, ['do', 'name']) && maybe(v['name'], text);
    case 'win':
    case 'holdWin':
      return within(v, ['do', 'side']) && isSide(v['side']);
    case 'either':
      return within(v, ['do', 'options']) && every(v['options'], (option) => every(option, isEffect));
    case 'when':
      return (
        within(v, ['do', 'if', 'then', 'else']) &&
        isTest(v['if']) &&
        every(v['then'], isEffect) &&
        maybe(v['else'], (list) => every(list, isEffect))
      );
    case 'note':
      return within(v, ['do', 'text']) && text(v['text']);
    default:
      return false;
  }
}
const isPart = (v: unknown): v is Part =>
  bag(v) &&
  within(v, ['id', 'label', 'when', 'once', 'times', 'choose', 'if', 'effects', 'note']) &&
  text(v['id']) &&
  maybe(v['label'], text) &&
  isWhen(v['when']) &&
  maybe(v['once'], flag) &&
  maybe(v['times'], count) &&
  maybe(v['choose'], (list) => every(list, isChoice)) &&
  maybe(v['if'], isTest) &&
  maybe(v['effects'], (list) => every(list, isEffect)) &&
  maybe(v['note'], text);

/** The well-formed parts of what a pack gives for one ability. */
export const reviveParts = (raw: unknown): Part[] => (Array.isArray(raw) ? raw.filter(isPart) : []);
/** The delegates of what a pack gives for one ability, each with its well-formed parts. */
export const reviveDelegates = (raw: unknown): Delegate[] =>
  Array.isArray(raw)
    ? raw.flatMap((d): Delegate[] =>
        bag(d) && text(d['id'])
          ? [{ id: d['id'], ...(text(d['label']) ? { label: d['label'] } : {}), parts: reviveParts(d['parts']) }]
          : [],
      )
    : [];
/**
 * The jinxes of what a pack gives. One is kept whole or not at all: half a rule would be acted on wrongly.
 */
export const reviveJinxes = (raw: unknown): Jinx[] =>
  Array.isArray(raw)
    ? raw.flatMap((j): Jinx[] => {
        if (!bag(j) || !within(j, ['id', 'characters', 'parts', 'alters']) || !text(j['id'])) return [];
        const characters = j['characters'],
          parts = j['parts'],
          alters = j['alters'];
        if (!Array.isArray(characters) || characters.length !== 2 || !characters.every(text)) return [];
        if (!maybe(parts, (list) => every(list, isPart))) return [];
        if (
          !maybe(alters, (list) =>
            every(
              list,
              (a) =>
                bag(a) &&
                within(a, ['character', 'part', 'unless', 'with', 'instead']) &&
                text(a['character']) &&
                maybe(a['part'], text) &&
                maybe(a['unless'], isTest) &&
                maybe(a['with'], isPart) &&
                maybe(
                  a['instead'],
                  (i) => bag(i) && within(i, ['if', 'effects']) && isTest(i['if']) && every(i['effects'], isEffect),
                ) &&
                (a['instead'] === undefined || a['part'] !== undefined) &&
                (a['part'] !== undefined || a['with'] !== undefined),
            ),
          )
        )
          return [];
        return [
          {
            id: j['id'],
            characters: [characters[0] as string, characters[1] as string],
            ...(parts === undefined ? {} : { parts: parts as Part[] }),
            ...(alters === undefined ? {} : { alters: alters as Alteration[] }),
          },
        ];
      })
    : [];
export const reviveWins = (raw: unknown): Win[] =>
  Array.isArray(raw)
    ? raw.filter((w): w is Win => bag(w) && within(w, ['side', 'when']) && text(w['side']) && isTest(w['when']))
    : [];
