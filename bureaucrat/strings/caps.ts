/** Post caps: what a seat is told about its public messages, and what the Storytellers set and read. */

const messages = (n: number) => `${n} message${n === 1 ? '' : 's'}`;
const phaseKind = (phase: 'day' | 'night') => (phase === 'day' ? 'day' : 'night');

/** The soft cap's warning, in the seat's thread with the Storytellers. */
export const over = (n: number) => `You're ${messages(n)} over the cap!`;
export const overDetail = (count: number, cap: number) => `-# ${count} of ${cap} public messages sent this phase.`;
export const snooze = 'Snooze';
export const snoozeTitle = 'Chat longer';
export const snoozeField = 'Remind me again in how many messages?';
export const snoozeHint = 'A positive number of messages';
export const snoozed = (n: number) => `-# Snoozed for your next ${messages(n)}.`;
export const snoozeInvalid = 'That is not a number of messages.';
export const snoozeNotYours = 'You need to be seated to do that.';

/** The hard cap's two notices, in the same thread. */
export const reached = (cap: number) => `You've hit the ${cap} message cap! Future messages will be deleted.`;
export const removed = (cap: number) => `You're over the ${cap} message cap! Your message was deleted.`;

/** `/caps`, to a seat. */
export const yours = (count: number, cap: number) => `You've sent ${count} of your ${cap} public messages this phase.`;
export const yoursUncapped = (count: number) =>
  `You've sent ${count} public message${count === 1 ? '' : 's'} this phase.`;
export const off = 'Message caps are disabled.';
export const notRunning = 'Message caps count once the game is running.';
export const notSeated = 'You are not seated in this game.';

/** `/caps`, to the Storytellers and Kibitzers. */
export const countsTitle = (phase: string) => `### Public messages · ${phase}`;
export const countsCap = (mode: 'soft' | 'hard', cap: number | null, phase: 'day' | 'night') =>
  cap === null
    ? `Messages are uncapped this game.`
    : `${mode === 'hard' ? 'Hard' : 'Soft'} cap of ${cap} a ${phaseKind(phase)}.`;
export const countsLine = (seat: number, who: string, count: number, cap: number | null) => {
  if (cap === null) return `${seat}. ${who} · **${count}**`;
  const mark = count > cap ? ` · ${count - cap} over` : count === cap ? ' · capped' : '';
  return `${seat}. ${who} · **${count}** of ${cap}${mark}`;
};
export const countsNobody = '*Nobody is seated.*';
export const refresh = 'Refresh';
export const watchersOnly = 'You must be a Storyteller or Kibitzer to do that.';

/** The Configuration window. */
export const configTitle = '### Post caps';
export const configNote = [
  'You can use this config pane to set message caps per player, per individual in-game day and night. Message caps do not apply to ST threads or whispers.',
  '**Soft caps**: seats that go over the recommended message cap are warned, but can snooze the warning at their own discretion.',
  '**Hard caps**: any messages over the cap are deleted.',
].join('\n');
export const modeButton = (mode: 'off' | 'soft' | 'hard') =>
  `Post caps · ${{ off: 'Off', soft: 'Soft', hard: 'Hard' }[mode]}`;
export const capButton = (cap: number | null) => `Cap · ${cap === null ? 'none' : cap}`;
export const capTitle = 'Message cap';
// A label holds 45 characters; the rest of the hint goes in the description.
export const capField = 'Messages per seat in each phase';
export const capFieldNote = 'Leave blank to uncap messages';
export const capInvalid = 'That is not a valid number.';
