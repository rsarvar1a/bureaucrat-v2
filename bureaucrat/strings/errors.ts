/**
 * Every refusal.
 *
 * Gathered because refusals are the rudest thing the bot does and the easiest
 * to get wrong one at a time: the same wall met twice should refuse in the same
 * words, and a member should never have to work out whether they met two walls.
 *
 * Two habits worth keeping when editing:
 *
 * **Name the way out, not the wiring.** "Ask an admin" is useful; "you lack the
 * Maintainer binding" tells whoever is reading how the doorway is built.
 *
 * **Refuse in the same register as the rest of the voice.** These are the
 * lines most likely to drift apologetic or stern relative to everything else,
 * because they get written in a hurry while fixing something else.
 */

/**
 * A record that is not this guild's, and a record that never existed.
 *
 * Deliberately one string for both. A custom id lifted from another server and
 * replayed here should learn nothing about what is over there, so "wrong
 * server" and "gone" have to be indistinguishable from the outside.
 */
export const notHere = 'That no longer exists.';

/** The players' square before the Storytellers' first Publish. */
export const seatingUnpublished = 'The Storytellers have not published the seating yet.';

/** Interactions never happen in DMs, but a stale one can arrive from nowhere. */
export const guildOnly = 'This can only be used inside the server.';

/** The ACL said no. Says nothing about which grant was missing. */
export const noPermission = 'You do not have permission to do this.';

/** Managing a queue entry is the Storyteller's, unless a grant says otherwise. */
export const notStoryteller = 'Only the Storyteller who created this entry can manage it.';
/** Which queue an entry waits in, and where: the server's to arrange. */
export const notModerator = 'Only a Moderator or a Manager can do this.';
export const queueHasNoCard = (name: string) =>
  `**${name}** has no card in the server, so there is no thread to put the entry's card in.`;
export const queueLocked = 'This queue is locked.';
export const noFreeSlot = () => `There are no free slots in that category.`;
export const notFrontOfQueue = 'Only the Storyteller at the front of the queue can claim a slot.';
export const signupsClosed = 'This entry is not taking signups.';

/** Running a game is its Storytellers', unless a grant says otherwise. */
export const notGameStoryteller = 'Only a Storyteller of this game can do this.';

/** A game command run somewhere that is not a game's channel or thread. */
export const noGameHere = 'This channel does not belong to a game.';

export const gameAlreadyEnded = 'That game has already ended.';
/** A reminder's timing, as `/reminders new` and its pane read it. */
export const badDuration = 'That is not a duration. Write it like `1d13h4m2s`.';
export const notGameChannel = "That channel is not part of this game. Pick the game's channel or one of its threads.";
export const badOffsets = 'Those are not heads-ups. Write them like `4h 2h 1h`, each shorter than the duration.';

export const renameBeforeEnd = 'This game has not ended yet; rename it with /game rename.';
export const gameNotRenamed = "Failed to rename the game's channel.";
/** Discord renames a channel only twice in ten minutes; `when` is a timestamp. */
export const gameRenameLimited = (when: string) =>
  `Discord only lets a channel be renamed twice in ten minutes. Try again ${when}.`;

/** Archiving files a finished game; who may file it is the owner or a server manager. */
export const gameNotEnded = 'End the game before archiving it.';
export const notGameArchiver = 'Only the owner of this game, a Moderator or a Manager can archive it.';
export const noArchive =
  "No archive category is set. A server manager can set one with `/archives manage`, or on the queue's Category tab.";
export const gameAlreadyArchived = 'That game is already in the archive.';
export const gameNotArchived = 'The game could not be moved.';
export const archiveGone = 'The archive category could not be found. Set it again.';

/** Rebuilding the config menu deletes what is there, so it is the owner's alone. */
export const notGameOwner = 'Only the owner of this game can do this.';

export const noConfigThread = 'This game has no config thread... where did it go?';

/** Provisioning failed; the log has the detail, the member needs the way out. */
export const gameNotCreated = 'Failed to set up the game.';

/** The member-facing side of a game: who is in it and what it plays on. */
export const notInGame = 'You are not part of this game.';
export const alreadyInGame = (role: string) => `You are already in this game as a ${role}.`;
export const nothingToWithdraw = "You haven't signed up for this game.";
export const seatedCannotWithdraw = 'You are seated already and cannot withdraw; ask a Storyteller for help.';
export const storytellerCannotWithdraw = 'Storytellers step down from the Members window, not from here.';
export const alreadySignedUp = 'You have already asked to join this game.';
export const noScript = 'This game has no script yet.';
export const noEntryScript = 'This entry has no script PDF to preview.';
export const pdfNoPages = 'Stored, but no pages could be drawn from it, so there is nothing to preview.';
export const lastStoryteller = 'A game needs at least one Storyteller.';
export const nothingSeated = 'Seat some players before starting.';
export const alreadyStarted = 'This game has already started.';
export const incomingSeated = 'That player already has a seat.';
export const liveInvalid = (reason: string) => `That is not a clocktower.live game state: ${reason}`;
export const liveNothingGiven = 'Attach the game state as a file, or paste it in the box.';

/** Why a whisper cannot be proposed, by the rule it broke. */
export const whisperRefused: Record<
  | 'not-running'
  | 'not-player'
  | 'invitee-not-player'
  | 'self'
  | 'no-group'
  | 'no-async'
  | 'no-neighbour'
  | 'not-neighbours'
  | 'over-budget'
  | 'in-whisper'
  | 'other-in-whisper'
  | 'duplicate'
  | 'night',
  string
> = {
  'not-running': 'Whispers open once the game starts.',
  'not-player': 'Only players may whisper here.',
  'invitee-not-player': 'You may only invite other players to whisper.',
  self: 'You cannot whisper with yourself!',
  'no-group': 'The Storytellers have not allowed group whispers.',
  'no-async': 'This game has no asynchronous whispers.',
  'no-neighbour': 'The Storytellers have not allowed neighbour whispers.',
  'not-neighbours': 'You can only open a neighbour whisper with your seated neighbour.',
  'over-budget': 'You have used up your whispers for today.',
  'in-whisper': 'You are in a whisper now; end it or ask to make it async first.',
  'other-in-whisper': 'Your neighbour is in a whisper now; wait until they have ended it.',
  duplicate: 'There is already an invitation or a whisper between you today.',
  night: 'It is night; whispers wait for day.',
};

/** Why an answer to an invitation did not take. */
export const whisperAnswer: Record<'not-invited' | 'answered' | 'closed' | 'over-budget' | 'in-whisper', string> = {
  'not-invited': 'You cannot accept this whisper!',
  answered: 'You have already answered.',
  closed: 'This whisper is no longer waiting on anyone.',
  'over-budget': 'You have used up your whispers for today.',
  'in-whisper': 'You are in a whisper now; end it or ask to make it async before you accept another.',
};
export const whisperAnswerBusy = (name: string) =>
  `**${name}** is in a whisper now; your yes would open this one, so wait until they have ended theirs.`;
export const whisperNotInvited = whisperAnswer['not-invited'];
export const whisperNotYours = 'You are not in this whisper.';

/** Why `/whispers end` did nothing. */
export const whisperEnd: Record<'not-in-thread' | 'not-open' | 'not-member' | 'already-ended', string> = {
  'not-in-thread': 'Run this inside the whisper you want to end.',
  'not-open': 'This whisper is already closed.',
  'not-member': whisperNotYours,
  'already-ended': 'You have already left this whisper.',
};

export const whisperRenameNotHere = 'Run this inside the whisper thread you want to rename.';

/** Why a promotion to async could not be asked for. */
export const whisperPromote: Record<
  'not-in-thread' | 'not-open' | 'not-member' | 'async' | 'free' | 'no-async' | 'promoting',
  string
> = {
  'not-in-thread': 'Run this inside the whisper you want to make async.',
  'not-open': 'This whisper is already closed.',
  'not-member': whisperNotYours,
  async: 'This whisper is async already.',
  free: 'A neighbour whisper has no need of it.',
  'no-async': 'This game has no asynchronous whispers.',
  promoting: 'A request is already waiting on an answer.',
};
export const whisperPromoteBudget = (names: string[]) =>
  `${names.join(', ')} ${names.length === 1 ? 'has' : 'have'} no async whisper left today.`;

/** Why an answer to a promotion request did not take. */
export const whisperPromoteAnswer: Record<'not-member' | 'answered' | 'closed' | 'over-budget', string> = {
  'not-member': whisperNotYours,
  answered: 'You have already answered.',
  closed: 'This request is no longer waiting on anyone.',
  'over-budget': 'You have no async whisper left today.',
};

/** Uploads are checked before they are read; the modal's own filter is advisory. */
export const uploadTooLarge = (limit: string) => `That file is too large; the limit is ${limit}.`;
export const uploadWrongType = (kind: string) => `That file is not a ${kind}.`;
export const uploadUnreachable = 'The file could not be downloaded from Discord. Try again.';
export const scriptInvalid = (reason: string) => `That script could not be read: ${reason}`;
export const nightsInvalid = (reason: string) => `That night order could not be read: ${reason}`;

/** Why a nomination, a vote or a lock was refused. */
export const nominationRefused: Record<string, string> = {
  notSeated: 'Only seated players may nominate.',
  notLead: "In this game only your hydra's lead acts for it.",
  notAlive: 'Only living players may nominate.',
  alreadyNominated: 'You have already nominated today.',
  alreadyNominee: 'That player has already been nominated today.',
  storytellerOff: 'The Storyteller cannot be nominated in this game.',
  closed: 'Nominations are closed.',
  badTarget: 'That player is not seated.',
  noChannel: 'There is nowhere to post the nomination.',
};
export const nominationsClosed = nominationRefused['closed']!;
/** A press on Phases while a phase change is still being carried out. */
export const phaseMoving = 'A phase change is still under way. The window comes back when it is done.';
export const votingClosed = 'That day is over: votes and arguments have closed.';
export const notVoting = 'You have no vote in this nomination.';
export const voteLocked = 'That vote has been locked.';
export const noGhostVote = 'You have no vote left: your ghost vote is spent.';
export const notDefendant = 'Only the nominee may set the defense.';
export const notPlaintiff = 'Only the accuser may edit the accusation.';
export const accusationLocked = 'The accusation is fixed once voting has begun.';
export const nothingToLock = 'Pick the seats first.';
export const everyHandLocked = 'Every vote is locked.';
export const handsUp = 'Every vote must be locked before the count is finalized.';
export const alreadyFinal = 'This count is already finalized.';
export const nominationGone = 'That nomination is gone.';
export const notNominatedToday = 'You have no open nomination today.';
export const notNomineeToday = 'Nobody has nominated you today.';
export const nothingOpenToVote = 'There is no open nomination to vote on.';
export const revealExists = 'This game already has a reveal; rename it with /reveal rename.';
export const needsStorytellerRole = "You need a Storyteller role to do that here. Ask the server's moderators.";
export const needsPlayerRole = "You need a Player role to sign up here. Ask the server's moderators.";
export const noReveal = 'This game has no reveal yet.';
export const revealNotPublished = 'The reveal has not been published yet.';
export const badMark = 'A mark is a whole number from 1 to 5.';

export const notAnArchive =
  "That is not one of this server's archive categories. Name one, or run this in a channel inside one.";

/** The offsite archive: the second server an ended game is copied into. */
export const noOffsite =
  'This server has no off-server archive set. A manager maps its archives to one with `/archives offsite manage`.';
export const notMapped =
  'This archive is not mapped to an off-server archive. A manager maps it with `/archives offsite manage`.';
export const offsiteNotManager = (guild: string): string =>
  `You need Manage Server on **${guild}** to send this server's games there.`;
export const familyMapped = 'That archive, or another category of its chain, is mapped already. Pick it to change it.';
export const offsiteTargetBad =
  'That server or category could not be found. Both are ids (Developer Mode, right-click, Copy ID), and the bot must be in the server.';
export const copyNotAChannel = 'Run this in the text channel to copy, or in one of its threads.';
export const offsiteSourceGone = "The game's channel could not be found.";
/** A copy stopped by a passing failure (the network, Discord, the database), with nothing skipped. */
export const offsiteTransient = (cause: string): string =>
  `Stopped on a passing failure (${cause}). Nothing was skipped; **Retry** carries on where it stopped.`;
export const offsiteNotReachable = (missing: string[]): string =>
  missing.length === 0
    ? 'The archive server or its category could not be reached. Is the bot in it?'
    : `In the archive server the bot is missing: ${missing.join(', ')}.`;
export const exportRunning = 'This game is being archived already. Its card says how far along it is.';
export const exportDone = 'This game has already been copied. Run it again with `fresh` to start over.';
export const nothingExported = 'This game has not been exported yet.';
export const storytellersDoNotRate = 'The ratings are for you, Storyteller; the players give them.';
export const ratingThreadGone = 'The reveal thread could not be reached.';
export const revealNotCreated = 'The reveal threads could not be created.';
export const notAdmitted = 'Could not add you to that thread.';
export const noSuchThread = 'That thread does not exist; nothing is shown there.';
export const nobodyToNominate = 'There is nobody left to nominate today.';
export const nobodyToNominateFor = 'No living player is seated to nominate on behalf of.';
/** `/recruit` and Messaging → Recruit. */
export const recruitStarted = 'Recruitment is for a game still taking signups; this one has started.';
export const recruitUnset =
  "No recruitment roles are set for this game. A Manager sets the server's in `/admin config` (Recruitment), or a queue's on its Roles tab.";
export const recruitCooldown = (when: string) => `This game has recruited recently. It may again ${when}.`;
export const recruitUnmentionable = (roles: string) =>
  `The bot cannot ping ${roles}. It needs **Mention @everyone, @here and All Roles** in the game channel, or the roles must be mentionable.`;
export const recruitFailed = 'The recruitment could not be posted in the game channel.';

/** `/signups signup` for a role the game's Storytellers have closed. */
export const gameSignupsClosed = (role: string) => `This game is not taking ${role} signups.`;
export const gameTakesNoSignups = 'This game is not taking signups.';
/** `/kibitz` and `/player`, the Storytellers' shortcuts into a game's membership. */
export const cannotAddBot =
  'A Discord bot account cannot join a game. A bot that plays is registered in `/admin config` (Bots) and added from Signups → Members.';
export const botNameRefused = (reason: 'empty' | 'too-long' | 'reserved' | 'markup') =>
  ({
    empty: 'A bot needs a name.',
    'too-long': 'That name is too long.',
    reserved: 'Discord will not let anything speak under a name with "discord" or "clyde" in it.',
    markup: "A bot's name cannot contain `@ # : * _ ~ | < >`, a backtick or a line break.",
  })[reason];
export const botNameTaken = (name: string) => `This server already has a bot called **${name}**.`;
export const botGone = 'That bot is no longer registered here.';
export const memberAlreadyInGame = (who: string, role: string) => `${who} is already in the game as a ${role}.`;
export const notRoleInGame = (who: string, role: string) => `${who} is not a ${role} in this game.`;

/** Why a Player could not become a head of a hydra (`games/hydra/rules.ts`). */
export const hydraRefused: Record<string, string> = {
  'no-seat': 'That seat is gone.',
  'empty-seat': 'There is nobody in this seat.',
  'not-player': 'Only a Player of this game can be a member of a hydra.',
  'already-head': 'They are a head of a hydra already.',
  'leads-hydra': 'This player already leads a hydra.',
  'seated-midgame': 'This game is in progress; substitute them instead.',
  full: 'A hydra holds five heads at most.',
};
export const notHead = (who: string) => `${who} is not a head of a hydra in this game.`;
export const notSeatedPlayer = (who: string) => `${who} is not seated in this game.`;
export const notMaskedHead = 'Only a head of a hydra can do that.';
export const hydraSilenced = 'Your hydra is in a whisper and cannot speak in the town square until it ends.';
export const hydraNotSaid = 'Failed to send this message. Please try again or tell a Storyteller.';
export const capped = 'Not said: your seat has sent every public message its cap allows this phase.';
export const hydraNoDen = 'Your hydra has no ST thread yet.';
export const hydraPermissions = (missing: string[]) =>
  `To speak for a hydra I need ${missing.join(', ')} on the game channel.`;
export const hydraAvatarNotUrl = 'Your avatar must be an https:// link to an image.';
export const hydraNothingSaid = 'Your hydra has said nothing here to change.';
export const hydraNotRelayed = 'That is not a message a hydra said.';
export const hydraWhoNotYours = 'Only a Storyteller or a Kibitzer may ask who wrote for a hydra.';
export const whisperBySeat = 'In this game a whisper is invited by seat: give the seat number.';
export const whisperNoSuchSeat = 'Nobody holds that seat.';
export const hydraListHidden = 'Who is in which hydra is hidden in this game.';
export const hydraReplyNotMessage = 'That is not a message link or ID.';
export const hydraReplyNotFound =
  'That message is not somewhere your hydra can speak. Give a link, or pick where it is first and give its ID.';
export const hydraReplyNotThere = (where: string) => `The message you are replying to is not in ${where}.`;
export const hydraAvatarNotImage = 'The avatar must be a PNG, JPEG, GIF or WebP image under 8 MB.';
export const hydraAvatarNotKept = 'I could not post the image here to keep it, so the avatar was not changed.';
export const rankingOff = 'The player ranking is turned off in this server.';
export const whisperNobodyNamed = 'Say who to whisper with: a player, or a seat number.';
export const hydraLeadOnly = nominationRefused['notLead']!;
export const notAnEndedGame =
  'Topics are opened on games that have ended: run this in an archived game channel, or in a copy of one.';
export const topicNotOpened = 'The thread for the topic could not be opened here.';
export const topicGone = 'That topic no longer exists.';
export const noTopicsHere = 'This game has no topics yet. Open one with /topics new.';
export const notOfAGame = 'That message is not part of an archived game.';
export const briefNeeded = 'Say in a few words what the topic is about.';
export const notAnnotator = 'Taking part in topics is kept to certain roles in this server.';
