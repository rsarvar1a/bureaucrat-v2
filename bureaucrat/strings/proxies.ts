/**
 * Proxied ways of taking part: a Backpacker reading along with one Player
 * now; seats that speak under their own name later. The refusals are here
 * too, so the whole family can be read in one place.
 */

/** Backpacking: reading along with one Player. */
export const backpackChoice = 'Read along with one player, read-only';
export const backpackPickTitle = '### Backpack a player';
export const backpackPickNote = "Follow along with this player's perspective!";
export const backpackPickEntryNote = "Follow along with this player's perspective!";
export const backpackNobody = '*There are no players to backpack.*';
export const backpackSignedUp = 'signed up, not in yet';
export const backpackEntrySuffix = (host: string) => ` (backpacking ${host})`;
export const backpackAsked = (game: string, host: string) => `You have requested to backpack ${host} in **${game}**.`;
export const backpackCard = (backpacker: string, host: string, message: string | null) =>
  `${host}, ${backpacker} would like to **backpack** you this game.` + (message ? `\n> ${message}` : '');
export const backpackCardNote = '-# Backpacking must be approved both by you and by a Storyteller.';
export const backpackAgreed = (backpacker: string, host: string) => `${host} agreed to be backpacked by ${backpacker}.`;
export const backpackRefused = (backpacker: string, host: string) =>
  `${host} would rather not be backpacked by ${backpacker}.`;
export const backpackClosed = 'This backpack request is closed.';
export const backpackApplication = (host: string, agreed: boolean) =>
  `to backpack ${host} (${agreed ? 'accepted' : 'pending'})`;
export const backpackAwaiting = (who: string) => `${who} is still waiting on their Player's answer.`;
export const backpackHostGone = (who: string) => `${who}'s requested host is not a Player yet...`;
export const backpackerOf = (host: string | null) => (host ? `backpacking ${host}` : 'no host');
export const backpackPromoted = (who: string) => `${who} has been moved to Kibitz.`;
export const backpackRemoved = (who: string) => `${who} is no longer a backpacker.`;
export const backpackAddNote = '-# Backpackers can join using `/backpack request`.';

/** Refusals. */
export const backpackNoHost = "Pick one of this game's Players to backpack.";
export const backpackSelf = 'You cannot backpack yourself.';
export const backpackNotAsked = 'You are not the player being asked to host!';
export const notBackpacker = (who: string) => `${who} is not a Backpacker in this game.`;
export const backpackNotYours = 'Only a Storyteller or backpacking host can decline.';

/** Under a Player in a role listing: who reads along with them, or has asked to. */
export const backpackersLine = (names: string[]) => `-# backpackers: ${names.join(', ')}`;
/** After a name in a comma-separated listing, where there is no line beneath it. */
export const backpackedBy = (names: string[]) => (names.length > 0 ? ` (backpackers: ${names.join(', ')})` : '');
export const backpackPending = (name: string) => `${name} *(pending)*`;
/** Said in a Player's ST thread when their Backpacker arrives: the rule kept on honour. */
export const backpackWelcome = (backpacker: string, host: string) =>
  `**${backpacker}** is now backpacking **${host}**.\n-# Feel free to type in this ST thread unless requested otherwise, but do not type in any other channel or thread in this game!`;

/** Hydras: several members, the heads, playing one seat. */
export const headJoined = (who: string) => `**${who}** is now a head of this hydra!`;
export const headLeft = (who: string) => `**${who}** is no longer a head of this hydra.`;
export const hydraFormed = (name: string, heads: string[]) => `**${name}** is a hydra of ${heads.join(', ')}.`;
export const hydraHeadAdded = (who: string, hydra: string) => `${who} is now a head of ${hydra}.`;
export const hydraHeadRemoved = (who: string) => `${who} is no longer a head of a hydra.`;
export const hydraLeadChanged = (who: string) => `${who} now leads their hydra.`;
export const hydraDissolved = (n: number) =>
  n === 0 ? 'That seat had no other heads.' : `Dissolved: ${n} ${n === 1 ? 'head was' : 'heads were'} unseated!`;
export const hydraNone = '*There are no hydras in this game.*';
export const hydraListTitle = '### Hydras';
export const hydraListLine = (seat: number, called: string) => `${seat}. ${called}`;
export const hydraSomeRefused = (reasons: string[]) => `Not everyone could join: ${reasons.join(' ')}`;

/** The Heads pane of a seat (`gseatheads`). */
export const hydraHeadsButton = 'Heads';
export const hydraPaneTitle = (seat: number, name: string | null) => `### Seat ${seat}${name ? ` · ${name}` : ''}`;
export const hydraPaneNote =
  '-# All players in this hydra have equal permissions; please come to an internal consensus before making actions!';
export const hydraLeadMark = ' · lead';
export const hydraEmptySeat = 'This hydra has no player.';
export const hydraSeatGone = 'That seat is gone.';
export const hydraAdd = 'Add heads';
export const hydraFull = 'This hydra is full';
export const hydraNobodyToAdd = 'No Player is free to join';
export const hydraCandidateUnseated = 'unseated';
export const hydraCandidateSeated = (seat: number) => `gives up seat ${seat}`;
export const hydraPick = 'Pick a head';
export const hydraNameButton = 'Name';
export const hydraNameTitle = 'Hydra name';
export const hydraNameField = 'Name';
export const hydraMakeLead = 'Make lead';
export const hydraRemoveHead = 'Remove head';
export const hydraDissolve = 'Dissolve';
/** In a member listing, after a head's seat. */
export const headOf = (hydra: string) => `head of ${hydra}`;

/** Speaking as a hydra in a conjoined game: `/say`, the den's Speak card, and the prompts a head replies to. */
export const sayTitle = (hydra: string) => `### Speak as ${hydra}`;
export const sayPreview = (words: string | null, file: string | null) =>
  [words ? `> ${words.split('\n').join('\n> ')}` : null, file ? `-# with ${file}` : null].filter(Boolean).join('\n');
export const sayKindPlaceholder = 'Where to speak';
export const sayKind = { town: 'Town square', public: 'A public thread', whisper: 'A whisper' };
export const sayThreadPlaceholder = { town: 'Town square', public: 'Which thread', whisper: 'Which whisper' };
export const saySend = 'Send';
export const saySaid = (url: string) => `Sent! ${url}`;
export const mouthpiecePrompt = (_hydra: string, where: string) =>
  `**Reply to this message** to speak as your hydra in ${where}.`;
export const denCard = () => `### Hydra relay`;
export const denSpeak = 'Speak';

/** The Seating settings: whether hydras speak as one, and how what a head types gets said. */
export const hydraVoiceNote = (voice: 'separable' | 'conjoined') =>
  voice === 'separable'
    ? 'Each member of a hydra speaks in town square and whispers independently, but shares mechanics with their hydra.'
    : 'Members of the hydra chat through the bot and are presented externally under a fake profile.';
export const hydraVoiceButton = (voice: 'separable' | 'conjoined') =>
  `Hydras · ${voice === 'conjoined' ? 'chat through the hydra profile' : 'chat separately'}`;
export const hydraRelayButton = (relay: 'in-place' | 'den') =>
  `Relay · ${relay === 'in-place' ? 'in place' : 'from their ST thread'}`;
export const hydraAvatarField = 'avatar for the hydra profile';
export const hydraEdited = 'Edited.';
export const hydraUnsaid = 'Taken back.';
export const hydraWho = (who: string, hydra: string) => `${who} wrote that for ${hydra}.`;
export const hydraSplitsButton = (splits: 'known' | 'hidden') => `Splits · ${splits}`;
export const hydraSplitsNote = 'Hydras are opaque and only known to Storytellers and Kibitzers.';
export const hydraRevealTitle = '### Hydras';
export const hydraRevealLine = (hydra: string, heads: string[]) => `**${hydra}** was ${heads.join(', ')}.`;
export const hydraHiddenNudge = () =>
  `Your message was deleted because this game is in proxy mode. Target your **Speak…** button here, or the \`/say\` command.`;
export const boothNote = (hydra: string) =>
  `This is **${hydra}**'s side of the whisper. Messages you send here are relayed to the other whisper participants as **${hydra}**, and what they say is relayed to you here.`;
export const hydraInvited = (hydra: string, where: string) =>
  `**${hydra}** has been invited to a whisper. Any of you can answer on the card in ${where}.`;
export const hydraNominated = (hydra: string) => `**${hydra}** has been nominated.`;
export const sayReply = 'Reply to...';
export const sayReplyChange = 'Change reply...';
export const sayReplyTitle = 'Reply to a message';
export const sayReplyField = 'Message link or ID (empty for none)';
export const sayReplying = (url: string) => `-# ↩ Replying to ${url}`;
export const mouthpieceReplying = (url: string) => `-# ↩ Replying to ${url}`;
export const hydraAvatarUpload = 'Or upload an avatar image';
export const hydraAvatarKept = (hydra: string) => `Avatar for **${hydra}**.`;
export const hydraAuthorityButton = (authority: 'any' | 'lead') =>
  `Acts · ${authority === 'lead' ? 'lead only' : 'any head'}`;
export const hydraAuthorityNote =
  "Only a hydra's lead nominates, votes and makes or answers whispers for it. Change the lead in Seating → Heads…, or with `/hydra lead`.";
export const denNoTarget = 'Where would you like to speak?';
export const sayWriteNote = '-# Chat through your hydra.';
export const sayWrite = 'Write…';
export const sayWriteEdit = 'Edit…';
export const sayWriteTitle = 'Speak as your hydra';
export const sayWriteContent = 'Message';
export const sayWriteFile = 'Attachment';
export const townNote =
  'Welcome to the public view of the town square.';
export const townSideNote =
  'Welcome to your hydra\'s copy of the town square. Anything you say here is copied over to every other hydra\'s view of the town square, so be careful!';
export const townBoothNote = (hydra: string) =>
  `This is **${hydra}**'s side of the town square.`;
export const hydraTownButton = (threads: boolean) => `Town · ${threads ? 'a thread each' : 'in the channel'}`;
export const hydraTownNote =
  'Towns square is threaded.';
export const hydraConfigTitle = '### Hydras';
export const hydraNoneNote = '-# These only apply to hydras, not solo players.';
