// A small Clocktower pack for tests: the characters the propositions use, with what their abilities
// do taken from the tracked encodings. No art, no almanac text.

import { ABILITIES, DELEGATES, JINXES, WINS } from '../scripts/clocktower-abilities';
import { reading, shown, standing, type Standing } from '../src/engine/derive';
import { holds } from '../src/engine/interp';
import { answerAt, offersOf, roomAt } from '../src/engine/offer';
import { comesUp, owing, partsOf, pickOf, placed, spotOf } from '../src/engine/step';
import { emptyTree, play, worlds, type Tree } from '../src/engine/tree';
import {
  emptyWorld,
  STORYTELLER,
  type Answer,
  type Answers,
  type Entry,
  type Instance,
  type Mutation,
  type World,
} from '../src/engine/types';
import type { FieldKind, Test } from '../src/pack/ability';
import type { Rulepack } from '../src/pack/types';
import { opened } from './kernel';
import { FIRST_NIGHT, OTHER_NIGHTS } from './night-order';

const CAST: Record<string, string> = {
  washerwoman: 'townsfolk',
  investigator: 'townsfolk',
  chef: 'townsfolk',
  empath: 'townsfolk',
  dreamer: 'townsfolk',
  undertaker: 'townsfolk',
  monk: 'townsfolk',
  soldier: 'townsfolk',
  mayor: 'townsfolk',
  virgin: 'townsfolk',
  tealady: 'townsfolk',
  grandmother: 'townsfolk',
  philosopher: 'townsfolk',
  acrobat: 'townsfolk',
  sage: 'townsfolk',
  minstrel: 'townsfolk',
  courtier: 'townsfolk',
  sailor: 'townsfolk',
  gambler: 'townsfolk',
  fool: 'townsfolk',
  professor: 'townsfolk',
  towncrier: 'townsfolk',
  alchemist: 'townsfolk',
  pixie: 'townsfolk',
  cannibal: 'townsfolk',
  bountyhunter: 'townsfolk',
  poppygrower: 'townsfolk',
  preacher: 'townsfolk',
  princess: 'townsfolk',
  slayer: 'townsfolk',
  innkeeper: 'townsfolk',
  flowergirl: 'townsfolk',
  choirboy: 'townsfolk',
  ravenkeeper: 'townsfolk',
  pacifist: 'townsfolk',
  fortuneteller: 'townsfolk',
  lycanthrope: 'townsfolk',
  sweetheart: 'outsider',
  lunatic: 'outsider',
  goon: 'outsider',
  moonchild: 'outsider',
  barber: 'outsider',
  klutz: 'outsider',
  mutant: 'outsider',
  heretic: 'outsider',
  golem: 'outsider',
  recluse: 'outsider',
  drunk: 'outsider',
  hatter: 'outsider',
  saint: 'outsider',
  puzzlemaster: 'outsider',
  poisoner: 'minion',
  scarletwoman: 'minion',
  baron: 'minion',
  spy: 'minion',
  witch: 'minion',
  assassin: 'minion',
  devilsadvocate: 'minion',
  pithag: 'minion',
  boffin: 'minion',
  marionette: 'minion',
  widow: 'minion',
  mezepheles: 'minion',
  cerenovus: 'minion',
  eviltwin: 'minion',
  imp: 'demon',
  pukka: 'demon',
  lleech: 'demon',
  shabaloth: 'demon',
  zombuul: 'demon',
  nodashii: 'demon',
  po: 'demon',
  vigormortis: 'demon',
  fanggu: 'demon',
  yaggababble: 'demon',
  apprentice: 'traveler',
  bureaucrat: 'traveler',
  thief: 'traveler',
  butcher: 'traveler',
  gnome: 'traveler',
  // The rest of the characters given in parts.
  steward: 'townsfolk',
  knight: 'townsfolk',
  noble: 'townsfolk',
  clockmaker: 'townsfolk',
  librarian: 'townsfolk',
  shugenja: 'townsfolk',
  highpriestess: 'townsfolk',
  balloonist: 'townsfolk',
  general: 'townsfolk',
  chambermaid: 'townsfolk',
  villageidiot: 'townsfolk',
  snakecharmer: 'townsfolk',
  mathematician: 'townsfolk',
  king: 'townsfolk',
  cultleader: 'townsfolk',
  oracle: 'townsfolk',
  exorcist: 'townsfolk',
  gossip: 'townsfolk',
  savant: 'townsfolk',
  alsaahir: 'townsfolk',
  engineer: 'townsfolk',
  nightwatchman: 'townsfolk',
  seamstress: 'townsfolk',
  huntsman: 'townsfolk',
  artist: 'townsfolk',
  fisherman: 'townsfolk',
  juggler: 'townsfolk',
  amnesiac: 'townsfolk',
  farmer: 'townsfolk',
  banshee: 'townsfolk',
  magician: 'townsfolk',
  atheist: 'townsfolk',
  hermit: 'outsider',
  butler: 'outsider',
  ogre: 'outsider',
  tinker: 'outsider',
  plaguedoctor: 'outsider',
  politician: 'outsider',
  zealot: 'outsider',
  damsel: 'outsider',
  snitch: 'outsider',
  godfather: 'minion',
  harpy: 'minion',
  fearmonger: 'minion',
  psychopath: 'minion',
  wizard: 'minion',
  xaan: 'minion',
  wraith: 'minion',
  summoner: 'minion',
  goblin: 'minion',
  boomdandy: 'minion',
  mastermind: 'minion',
  vizier: 'minion',
  organgrinder: 'minion',
  ojo: 'demon',
  kazali: 'demon',
  vortox: 'demon',
  legion: 'demon',
  lordoftyphon: 'demon',
  alhadikhia: 'demon',
  riot: 'demon',
  leviathan: 'demon',
  barista: 'traveler',
  harlot: 'traveler',
  cacklejack: 'traveler',
  gunslinger: 'traveler',
  matron: 'traveler',
  gangster: 'traveler',
  bonecollector: 'traveler',
  judge: 'traveler',
  beggar: 'traveler',
  deviant: 'traveler',
  scapegoat: 'traveler',
  bishop: 'traveler',
  voudon: 'traveler',
  // Held by the Storyteller.
  angel: 'fabled',
  buddhist: 'fabled',
  deusexfiasco: 'fabled',
  djinn: 'fabled',
  doomsayer: 'fabled',
  duchess: 'fabled',
  ferryman: 'fabled',
  fibbin: 'fabled',
  fiddler: 'fabled',
  hellslibrarian: 'fabled',
  revolutionary: 'fabled',
  sentinel: 'fabled',
  spiritofivory: 'fabled',
  toymaker: 'fabled',
  bigwig: 'loric',
  bootlegger: 'loric',
  gardener: 'loric',
  godofug: 'loric',
  hindu: 'loric',
  knaves: 'loric',
  pope: 'loric',
  stormcatcher: 'loric',
  tor: 'loric',
  ventriloquist: 'loric',
  zenomancer: 'loric',
};
// The almanac's flags, and the two whose holder takes a step after dying (as the pack's builder has them).
const WORKS_WHEN_DEAD = [
  'sweetheart',
  'heretic',
  'spy',
  'recluse',
  'moonchild',
  'klutz',
  'puzzlemaster',
  'atheist',
  'politician',
];
const IGNORES_OWN_DROISON = ['ogre'];
const title = (id: string) => id.charAt(0).toUpperCase() + id.slice(1);

export const CLOCKTOWER: Rulepack = {
  format: 'feynmann.rulepack',
  version: 1,
  id: 'clocktower-tests',
  name: 'Clocktower, for tests',
  types: [
    { id: 'townsfolk', label: 'Townsfolk', alignment: 'good' },
    { id: 'outsider', label: 'Outsider', alignment: 'good' },
    { id: 'minion', label: 'Minion', alignment: 'evil' },
    { id: 'demon', label: 'Demon', alignment: 'evil' },
    { id: 'traveler', label: 'Traveller', alignment: null },
    { id: 'fabled', label: 'Fabled', alignment: null, storyteller: true },
    { id: 'loric', label: 'Loric', alignment: null, storyteller: true },
  ],
  characters: Object.entries(CAST).map(([id, type]) => ({
    id,
    name: title(id),
    type,
    ability: '',
    worksWhenDead: WORKS_WHEN_DEAD.includes(id),
    ignoresOwnDroison: IGNORES_OWN_DROISON.includes(id) || undefined,
    parts: ABILITIES[id],
    delegates: DELEGATES[id],
  })),
  wins: WINS,
  night: { first: FIRST_NIGHT, other: OTHER_NIGHTS, markers: {} },
  jinxes: Object.entries(JINXES).map(([id, jinx]) => ({
    id,
    characters: id.split('/') as [string, string],
    ...jinx,
  })),
  sheet: { jinxes: 'djinn' },
  images: {},
};

type Picked = string | { character: string };
/** A Storyteller's choices inside a step, by name: see `Table.answers`. */
type Given = Record<string, Picked[] | number>;

/** A table: players by name, seated in the order given, each as the character of the same line. */
const at = worlds(CLOCKTOWER);
/**
 * A table is a scenario: every step is a move in a tree of mutations, as in the app, and the world is
 * the tree's, replayed. So what a test holds a table to is what the app shows of the same scenario.
 */
export class Table {
  tree: Tree = emptyTree();
  world: World = emptyWorld();
  constructor(seats: [name: string, character: string][]) {
    opened(this);
    for (const [name, character] of seats) this.play({ type: 'addPlayer', name, character });
  }
  private lenient = false;
  private habits: {
    name: string;
    part: string;
    choices: (Picked | null)[] | 'first';
    answers: Given;
    character?: string;
  }[] = [];
  /**
   * What a player does at their place on a night the test says nothing else of it: the same choice,
   * made as a step of its own each night it is owed (S5). A table has to play its whole night; this
   * says how the players a case is not about play theirs.
   */
  usually(
    name: string,
    part: string,
    /** `'first'`: whoever its words allow first, in seat order (a choice that has to differ from night to night). */
    choices: (Picked | null)[] | 'first',
    answers: Given = {},
    character?: string,
  ): this {
    this.habits = [
      ...this.habits.filter((h) => h.name !== name || h.part !== part),
      { name, part, choices, answers, character },
    ];
    return this;
  }
  /**
   * One step of play. A table is lawful play all the way down: a step the engine refuses (P15, P16:
   * not the ability's occasion, a choice its words do not allow) fails the test, unless the test is
   * showing the refusal (`refusal`).
   */
  play(mutation: Mutation): this {
    this.tree = play(this.tree, mutation);
    this.world = at(this.tree, this.tree.cursor);
    if (this.world.refused !== null && !this.lenient)
      throw new Error('Not lawful play: ' + this.world.refused + ' ' + JSON.stringify(mutation));
    return this;
  }
  /** Why the engine refuses a step: the test holds that it does. Nothing of the step is done. */
  refusal(step: (table: this) => unknown): string {
    this.lenient = true;
    try {
      step(this);
    } finally {
      this.lenient = false;
    }
    if (this.world.refused === null) throw new Error('The step was taken, where it was to be refused.');
    return this.world.refused;
  }
  /** A player by name; `Storyteller` is whoever holds what no player does (A14). */
  id(name: string): string {
    return name === 'Storyteller' ? STORYTELLER : this.world.players.find((p) => p.name === name)!.id;
  }
  /** The Storyteller holds a character's ability: a Fabled, a Loric. */
  hold(character: string): this {
    return this.play({ type: 'hold', character });
  }
  /** What the Storyteller holds for a jinx, once both its characters have been in play (J1). */
  jinx(id: string): Instance | undefined {
    return this.world.instances.find((x) => x.jinx === id && !x.gone);
  }
  /** The ability a player holds, by character: the one not gone. `Name:character` says which in one word. */
  ability(name: string, character?: string): string {
    const [who, which] = name.split(':') as [string, string | undefined],
      holder = this.id(who),
      wanted = character ?? which;
    return this.world.instances.find((x) => x.holder === holder && !x.gone && (!wanted || x.ability === wanted))!.id;
  }
  /** The abilities a player holds that are not gone, by character. A delegate is part of its ability (A13), and a jinx is none. */
  holds(name: string): string[] {
    return this.world.instances
      .filter((x) => x.holder === this.id(name) && !x.gone && x.delegate === undefined && x.jinx === undefined)
      .map((x) => x.ability);
  }
  /** The delegate a player's ability has, if it has one. */
  shadow(name: string, character?: string): Instance | undefined {
    const root = this.ability(name, character);
    return this.world.instances.find((x) => x.source === root && x.delegate !== undefined && !x.gone);
  }
  /** Which of a player's instances has a part: the ability, or a delegate of it. */
  having(name: string, part: string, character?: string): string {
    const [who, which] = name.split(':') as [string, string | undefined],
      holder = this.id(who),
      wanted = character ?? which,
      found = this.world.instances.find(
        (x) =>
          x.holder === holder &&
          !x.gone &&
          (!wanted || x.ability === wanted) &&
          partsOf(CLOCKTOWER, x).some((p) => p.id === part),
      );
    return found?.id ?? this.ability(name, character);
  }
  instance(id: string): Instance {
    return this.world.instances.find((x) => x.id === id)!;
  }
  clock(...to: ('night' | 'day' | 'dusk')[]): this {
    for (const phase of to) {
      this.idle();
      this.play({ type: 'clock', to: phase });
    }
    return this;
  }
  /**
   * A night is stepped place by place, and none is passed over (S5). The places that ask nothing of
   * anyone (a telling, a choice that may be declined, what happens of itself) are stepped here as
   * they come, each a step of its own in the tree: up to the place of a call about to be made, or to
   * the end of the night. A place that asks for a choice is the test's to step, and the engine
   * refuses whatever is tried past it.
   */
  private idle(until?: { instance: string; part: string }): void {
    if (this.world.clock.phase !== 'night' || this.world.asked.some((ask) => ask.halts)) return;
    let stop: number | undefined;
    if (until) {
      const x = this.world.instances.find((i) => i.id === until.instance),
        part = x && partsOf(CLOCKTOWER, x).find((p) => p.id === until.part);
      if (!x || !part || !(comesUp(this.world, x, part) || placed(part))) return;
      stop = spotOf(this.world, CLOCKTOWER, x);
      if (stop < 0) return;
    }
    for (let n = 0; n < 200; n += 1) {
      const owed = owing(this.world, CLOCKTOWER),
        first = owed[0];
      if (!first || (stop !== undefined && (first.at < 0 || first.at >= stop))) return;
      const group = (first.at < 0 ? [first] : owed.filter((one) => one.at === first.at)).map((one) => ({
        ...one,
        habit: this.habits.find(
          (h) =>
            (h.name === 'Storyteller'
              ? STORYTELLER
              : this.world.players.find((p) => p.name === h.name.split(':')[0])?.id) === one.x.holder &&
            h.part === one.part.id &&
            (h.character === undefined || h.character === one.x.ability),
        ),
      }));
      if (
        !group.every(
          (one) =>
            one.habit !== undefined ||
            (pickOf(one.part) === undefined &&
              ((one.part.choose ?? []).length === 0 || !!one.part.choose?.[0]?.optional)),
        )
      )
        return;
      const calls = group.map((one) => ({
        instance: one.x.id,
        part: one.part.id,
        choices: !one.habit
          ? []
          : one.habit.choices === 'first'
            ? this.first(one.x, one.part.id)
            : this.picked(one.habit.choices),
      }));
      const lenient = this.lenient;
      this.lenient = false;
      try {
        this.play({
          type: 'run',
          ...calls[0]!,
          ...(calls.length > 1 ? { with: calls.slice(1) } : {}),
          answers: this.answers(Object.assign({}, ...group.map((one) => one.habit?.answers ?? {})) as Given),
        });
      } finally {
        this.lenient = lenient;
      }
    }
  }
  /** The night stepped up to a part's place, with that part not yet called: to look at what is offered there. */
  before(name: string, part: string, character?: string): this {
    this.idle({ instance: this.having(name, part, character), part });
    return this;
  }
  /** The first choices a part's words allow, in seat order; none where there is nobody to choose. */
  private first(x: Instance, part: string): Answer[] {
    const offer = offersOf(
      this.world,
      CLOCKTOWER,
      x,
      CLOCKTOWER.characters.map((c) => c.id),
    ).find((one) => one.part.id === part);
    if (!offer) return [];
    const picked: string[] = [];
    offer.slots.forEach((slot, n) => {
      const room = slot.choice.of === 'player' ? roomAt(this.world, CLOCKTOWER, offer, picked, n) : slot.characters;
      picked[n] = room[0] ?? '';
    });
    return offer.slots.map((slot, n) => answerAt(slot, picked[n]));
  }
  /** Where a call falls on tonight's sheet (S5): its ability's place, a delegate's reminders before the call. */
  spot(name: string, part: string, character?: string): number {
    const x = this.instance(this.having(name, part, character)),
      of = partsOf(CLOCKTOWER, x).find((p) => p.id === part);
    return of ? spotOf(this.world, CLOCKTOWER, x) : -1;
  }
  /** The calls of one place on the night's sheet, as the one step they are (S1): each as `run` takes it. */
  together(
    calls: [name: string, part: string, choices?: (Picked | null)[], character?: string][],
    answers: Given = {},
  ): this {
    const [first, ...rest] = calls.map(([name, part, choices = [], character]) => ({
      instance: this.having(name, part, character),
      part,
      choices: this.picked(choices),
    }));
    if (!first) return this;
    this.idle(first);
    return this.play({ type: 'run', ...first, with: rest, answers: this.answers(answers) });
  }
  private picked(choices: (Picked | null)[]): Answer[] {
    return choices.map((c): Answer => (c === null ? null : typeof c === 'string' ? { player: this.id(c) } : c));
  }
  /**
   * Runs a part of a player's ability. A choice is a player's name, or `{ character }`; a selection
   * the part leaves to the Storyteller (a grant's, a belief's) follows its choices.
   */
  run(name: string, part: string, choices: (Picked | null)[] = [], answers: Given = {}, character?: string): this {
    const instance = this.having(name, part, character);
    this.idle({ instance, part });
    return this.play({
      type: 'run',
      instance,
      part,
      choices: this.picked(choices),
      answers: this.answers(answers),
    });
  }
  /** A part run as the one step it is, with nothing of the night stepped on the way to it: to show what the engine makes of it. */
  only(name: string, part: string, choices: (Picked | null)[] = [], answers: Given = {}, character?: string): this {
    return this.play({
      type: 'run',
      instance: this.having(name, part, character),
      part,
      choices: this.picked(choices),
      answers: this.answers(answers),
    });
  }
  nominate(by: string, whom: string, answers: Given = {}): this {
    return this.play({ type: 'nominate', by: this.id(by), whom: this.id(whom), answers: this.answers(answers) });
  }
  /** The votes the open nomination gets, which close it. */
  vote(...voters: string[]): this {
    return this.play({ type: 'vote', voters: voters.map((name) => this.id(name)) });
  }
  /** The day's execution: of the player named, else of whoever is on the block. */
  execute(name?: string, answers: Given = {}): this {
    return this.play({
      type: 'execute',
      ...(name ? { player: this.id(name) } : {}),
      answers: this.answers(answers),
    });
  }
  /**
   * The Storyteller's choices inside a step, by name: `'Name/part': ['Chosen']` (or `'Name:character/part'`
   * where a player holds several abilities), `'Name/part/either': 1` for an alternative,
   * `'Name/part/prevent': 1` to spare, `'Name/part/registers/Other': 1` for a player who registers
   * otherwise than they are, and `'Name/answers': 1` for which ability answers a kill of that player.
   */
  answers(given: Given): Answers {
    return Object.fromEntries(
      Object.entries(given).map(([key, value]) => {
        const [name, ...rest] = key.split('/') as [string, ...string[]],
          tail = rest.map((word, at) => (rest[at - 1] === 'registers' ? this.id(word) : word));
        return [
          [rest[0] === 'answers' ? this.id(name) : this.ability(name), ...tail].join('/'),
          typeof value === 'number' ? value : this.picked(value),
        ];
      }),
    );
  }
  /** The lines of the record of one kind. */
  recorded<E extends Entry['event']>(event: E): Extract<Entry, { event: E }>[] {
    return this.world.record.filter((e): e is Extract<Entry, { event: E }> => e.event === event);
  }
  /**
   * What a condition comes to when a player's ability reads it now: what a true telling of it would
   * be. `otherwise`: where a permission lets someone register otherwise to it, the Storyteller has them do so.
   */
  reads(name: string, test: Test, otherwise = false): boolean {
    return holds(
      {
        world: this.world,
        r: reading(this.world),
        pack: CLOCKTOWER,
        self: this.instance(this.ability(name)),
        registering: (_, __, truth) => (otherwise ? !truth : truth),
      },
      test,
    );
  }
  /** What a player has been told they are (Y3). */
  shown(name: string): string | null {
    return shown(this.world, reading(this.world), this.id(name));
  }
  alive(name: string): boolean {
    return this.world.players.find((p) => p.name === name)!.alive;
  }
  character(name: string): string | null {
    return this.world.players.find((p) => p.name === name)!.character;
  }
  alignment(name: string): string | null {
    return this.world.players.find((p) => p.name === name)!.alignment;
  }
  droisoned(name: string): boolean {
    return reading(this.world).droisoners(this.id(name)).length > 0;
  }
  functional(name: string, character?: string): boolean {
    return reading(this.world).functional(this.ability(name, character));
  }
  /** What an instance is: functional, dormant, a husk, a phantom, or gone. */
  stateOf(instance: string): Standing {
    return standing(this.world, reading(this.world), this.instance(instance)).state;
  }
  state(name: string, character?: string): Standing {
    return this.stateOf(this.ability(name, character));
  }
  /** The fields of a kind in force, each as `source>Target+Target`, in order. */
  forces(kind: FieldKind = 'droison'): string[] {
    const r = reading(this.world);
    return this.world.fields
      .filter((f) => this.world.active.includes(f.id) && (f.kind ?? 'droison') === kind)
      .map((f) => {
        const source = this.world.instances.find((x) => x.id === f.source)?.ability ?? 'outside',
          on = r.targets(f).map((id) => this.world.players.find((p) => p.id === id)!.name);
        return source + '>' + on.join('+');
      })
      .sort();
  }
  get log(): string {
    return this.world.log.join(' ');
  }
}
