/** Keyed by preset (`impl/discord/games/presets.ts`); listed in this order. `label` and `brief` cap at 100 characters. */
export const catalogue = {
  ravenswood: {
    label: 'Ravenswood Bluff',
    brief: 'Hybrid whispers, scaling budget, 1 async, neighbour whispers.',
    detail: 'The gold standard for longform Clocktower, revolving around a hybrid whisper budget.',
  },
  teensyville: {
    label: 'Teensyville',
    brief: 'Sync whispers only, budget of 2, no neighbour whispers.',
    detail: 'A setup balanced around smaller player counts.',
  },
  open: {
    label: 'Open Table',
    brief: 'Max whisper budget, sync or async, neighbour whispers.',
    detail: 'A variant that allows for effectively unlimited whispers. Useful for running livetext.',
  },
  correspondence: {
    label: 'Correspondence',
    brief: 'Async whispers only, budget of 3, neighbour whispers.',
    detail:
      'Primarly meant for slow-paced and timezone-diverse games. Ensure you are playing a script that tolerates a high degree of information sharing.',
  },
  townhall: {
    label: 'Town Hall',
    brief: 'No whispers.',
    detail: 'No whispers. All discussion is public.',
  },
  neighbours: {
    label: 'Neighbours Only',
    brief: 'Free neighbour whispers and nothing else.',
    detail: 'Players can only whisper their neighbours. Neighbour whispers are free.',
  },
  anonymous: {
    label: 'Anonymous',
    brief: 'Standard Clocktower, but with opaque players.',
    detail:
      "Implements anonymous Clocktower using 1-headed hydras. The game's signup list is public, but only Storytellers and Kibitzers know which player is in which seat.",
  },
  hydra: {
    label: 'Hydra',
    brief: 'Public hydras; increased whisper budgets.',
    detail:
      'Hydras are public and their members chat separately; they have an increased whisper budget. Any head can act.',
  },
  conjoined: {
    label: 'Conjoined Hydra',
    brief: 'Public hydras with relayed and unfied chat.',
    detail: 'Hydras are public but chat through their hydra profile. Any head can act.',
  },
  captained: {
    label: 'Captained Hydra',
    brief: 'Conjoined Hydra, but only the lead can act.',
    detail: 'Conjoined Hydra, but only the lead can nominate, vote and whisper.',
  },
  hidden: {
    label: 'Hidden Hydra',
    brief: 'Conjoined Hydra, but with hidden membership.',
    detail: 'Hydras are opaque and only known to Storytellers and Kibitzers. Members chat through their hydra profile.',
  },
} as const;

/** The first dropdown. `GROUPS` in `impl/discord/games/presets.ts` says which presets each holds. */
export const groups = {
  standard: { label: 'Standard', brief: 'Regular games at any table size.' },
  correspondence: { label: 'Correspondence', brief: 'Meant for slow play and highly complex formats.' },
  constrained: { label: 'Constrained', brief: 'Limited or no whispers.' },
  proxied: { label: 'Proxied', brief: 'Anonymous players and hydras.' },
} as const;

export const button = 'Presets…';
export const title = '### Presets';
export const intro = 'Presets overwrite whisper and hydra settings. Everything else is left alone.';
export const startedNote = 'Presets can only be applied before the game starts.';
export const pickGroup = 'Game type';
export const pick = 'Preset';
export const apply = 'Apply';
export const current = (label: string, modified: boolean) => `-# Preset: **${label}**${modified ? ' (modified)' : ''}`;
export const picked = (label: string, detail: string) => `**${label}**\n${detail}`;
export const applied = (label: string) => `Applied **${label}**.`;
export const notApplied = (label: string, missing: string[]) =>
  `**${label}** was not applied because I am missing ${missing.join(', ')} on the game channel.`;

/** `/game new preset:` and its flat choice list. */
export const option = 'Preset to start from';
export const choice = (group: string, label: string) => (group === label ? label : `${group} · ${label}`);

/** The queue entry's Preset tab and card. */
export const entryTab = 'Preset';
export const entryTitle = (title: string) => `### Preset: ${title}`;
export const entryIntro = 'Applied when this entry is claimed.';
export const entryNone = { label: 'No preset', description: 'Default settings.' };
export const entryLine = (label: string | null) => `**Preset:** ${label ?? 'None'}`;
