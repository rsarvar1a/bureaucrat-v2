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
