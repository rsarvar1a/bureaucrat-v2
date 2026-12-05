/** The queue panes: the card's lock, `/queues manage`, the entry order, the move between queues and the modes. */

export const lockedNotice = 'This queue is **locked.** (you can still sign up as a Storyteller)';

export const noQueues = '*No queues in this server yet. `/queues new` to begin!*';

export const adminSettings = {
  heading: '### Queue settings',
  hint: 'Pick a queue to open its settings here.',
  pick: 'Pick a queue',
};

export const adminEntries = {
  heading: '### Entry order',
  hint: 'Pick a queue to arrange its entries.',
  pick: 'Pick a queue',
};

export const order = {
  heading: (queue: string) => `### Entry order: ${queue}`,
  empty: '*No entries to arrange.*',
  pick: 'Pick an entry',
  moving: (title: string) => `Which slot does **${title}** take? Everything from there on moves back one.`,
  slot: 'Slot…',
  button: 'Reorder Entries',
  settings: 'Queue settings',
  waiting: (stamp: number) => ` · not before <t:${stamp}:D>`,
};

export const promote = {
  threads: (channel: bigint) => `This queue is in threads mode and lives in ${channel}.`,
  channel: (channel: bigint) => `This queue is in channel mode and lives in ${channel}.`,
  button: 'Promote to a channel',
  prompt: 'Move this queue into its own channel. This cannot be undone.',
  pick: 'The queue moves to...',
  confirm: 'Promote',
  done: (channel: string) => `This queue now lives in <#${channel}>.`,
  failed: 'Failed to apply queue to the given channel.',
};

export const allQueues = 'All queues';

export const moveToQueue = {
  button: 'Move to Queue…',
  prompt: (title: string) => `Move **${title}** to the back of which queue?`,
  pick: 'Pick a queue',
  nowhere: '*There is no other queue in this server.*',
  moved: (title: string, queue: string) => `**${title}** has been moved to **${queue}**.`,
};
