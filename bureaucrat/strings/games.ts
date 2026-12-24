/** The winners select of `/game end` when nobody with a Discord account is seated. */
export const noPlayersSeated = 'No players seated';
/** The ephemeral member peek of a game nobody has joined. */
export const nobodyInGame = '*Nobody is in the game yet.*';
/** Pinged into the game channel whenever a day's nominations open; `where` is the bound thread, when there is one. */
export const nominationsOpen = (players: string, where: string | null) =>
  `${players} nominations are open!${where ? ` See ${where}.` : ''}`;
/** `/signups withdraw` on a pending application. */
export const withdrawn = (game: string) => `Your signup for **${game}** has been withdrawn.`;
/** `/signups withdraw` by a member not yet seated. */
export const left = (game: string, role: string) => `You have left **${game}**; you were a ${role}.`;

/**
 * The town square's download: the game as a state the grimoire loads. `packed` is the state when it
 * is short enough to read off the message; the file carries it either way.
 */
export const grimoireDownload = (packed: string | null, whole: boolean) =>
  [
    `${whole ? 'The whole grimoire, roles and all' : 'The town square'}: at <https://bureaucrat.app> press **State**, then paste this or drop the file.`,
    ...(packed ? ['```', packed, '```'] : []),
  ].join('\n');

/** The grimoire upload: what it took from the grimoire. */
export const liveApplied = (n: number) =>
  n === 0
    ? 'No seat was matched to a player, so nothing changed.'
    : `Copied ${n} ${n === 1 ? 'seat' : 'seats'} from the grimoire.`;
export const liveNothingMatched = 'Match at least one seat to a player.';
export const stThreadsProvided = (created: number, failed: string[]): string =>
  [
    created === 0 ? 'Every seat already has its ST thread.' : `Opened ${created} ST thread${created === 1 ? '' : 's'}.`,
    ...(failed.length > 0 ? [`Could not open one for: ${failed.join(', ')}.`] : []),
  ].join(' ');

/** `/game rename` and `/archives rename`. */
export const renamed = (from: string, to: string) => `**${from}** is now **${to}**.`;

/** The console's Close nomination, done. */
export const nominationClosed = 'Closed the nomination. Both players may nominate or be nominated again.';

/** The recruitment post: the pings, the call, the Storyteller's own words, and who sent it. */
export const recruitment = (pings: string, game: string, note: string | null, by: string) =>
  [
    pings,
    `📣 **${game}** is looking for players!`,
    ...(note ? [note] : []),
    `-# Sent by ${by} with \`/recruit\`.`,
  ].join('\n');
export const recruited = (where: string, next: string) =>
  `Recruitment posted in ${where}. The next is available ${next}.`;

/** Under a role's members: who has asked to join as it and not been answered. */
export const pendingLine = (names: string[]) => `-# pending: ${names.join(', ')}`;

/** The Phases window while a move is carried out (or finished later): where to, and what is being done now. */
export const phaseMoving = (to: string, doing: string) => `⏳ **Settling into ${to}** · ${doing}`;
export const phaseMovingNote =
  '-# Discord limits how fast threads lock and unlock, so this can take a while. The window comes back by itself.';
const counted = (done: number, total: number) => (total > 0 ? ` (${done}/${total})` : '');
export const phaseStep: Record<
  'rows' | 'nominations' | 'whispers' | 'neighbours' | 'threads' | 'voices',
  (done: number, total: number) => string
> = {
  rows: () => 'turning the page…',
  nominations: () => 'closing nominations…',
  whispers: () => 'closing whispers…',
  neighbours: () => "opening the neighbours' whispers…",
  threads: (done, total) => `locking and unlocking whisper threads${counted(done, total)}…`,
  voices: (done, total) => `giving town voices back${counted(done, total)}…`,
};
/** The Phases window after a move that Discord did not let finish. */
export const phaseLeftover = (n: number) =>
  `⚠️ ${n} ${n === 1 ? 'change' : 'changes'} did not go through, so a whisper thread or a town voice may be out of step.`;
export const phaseFinish = 'Finish the phase change';

/** `/signups signup` while the role is open: in at once, nobody to wait for. */
export const joined = (game: string, role: string) => `You have joined **${game}** as a ${role}.`;
/** The Applications window's line and buttons for how each role signs up. */
export const signupModeButton = (role: string, mode: string) => `${role}s · ${mode}`;
export const signupModesNote =
  '-# Open lets a signup straight in, Applications holds it for you to accept, Closed refuses it. Press to change.';

/** `/kibitz` and `/player`. */
export const memberAdded = (who: string, role: string, failedThreads: number) =>
  `${who} joins as a ${role}.` + (failedThreads > 0 ? ` Could not add them to ${failedThreads} thread(s).` : '');
export const memberRemoved = (who: string, role: string) => `${who} is no longer a ${role} in this game.`;

/** The pane behind `/game withdraw`, and what it says once done. */
export const withdrawTitle = (game: string) => `### Withdrawing ${game}`;
export const withdrawWarning =
  'The game ends here with no result and counts in no statistics. Its channel stays, to be archived like any ended game. This cannot be undone.';
export const withdrawRequeue = (queue: string, place: number | null) =>
  `It goes back into **${queue}** ${place === null ? 'at the back of the queue' : `at position ${place}`}, with its script, its members as accepted signups and its applicants still pending.`;
export const withdrawNoRequeue = 'It does not go back into a queue.';
export const withdrawButton = 'Withdraw game';
export const gameWithdrawn = (game: string, queue: string | null) =>
  `**${game}** has been withdrawn.${queue ? ` It is back in **${queue}**.` : ''}`;
