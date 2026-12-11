import { expandPings } from '../hydra/relay-rule';
import { borrowedSource, emojiUrl } from './emoji-rules';

/** Whom a message's mentions resolve to, for a reader that has no Discord to ask. */
export type Names = {
  /** Everyone in the game by member id: their role, and the number of the seat they hold or share. */
  members: Map<string, { role: string; seat: string | null; number: number | null }>;
  /** The game's own Discord roles by id, as the lower-case plural of what they are (`players`). */
  roles: Map<string, string>;
  /** The held seats by number, for a `!7` typed where nothing wrote it out. */
  seats?: Map<number, string>;
  /** What the emoji the bot keeps copies of are called, by the id of the emoji copied. */
  emoji?: Map<string, string>;
};

export type Tidied = {
  content: string;
  /** The message a relayed quote line pointed at, if the text opened with one. */
  quoted: string | null;
  mentions: { seats: string[]; roles: string[] };
  /** The custom emoji in the text, each written there as `:name:`. */
  emoji: { name: string; animated: boolean; url: string }[];
};

const QUOTE =
  /^-# ↩ (?:\[[^\]\n]*\]\(https:\/\/discord\.com\/channels\/\d+\/\d+\/(\d+)\)|\*\*[^\n]*?\*\*)[^\n]*(?:\n|$)/;

/**
 * Text as a program can read it. A webhook cannot reply, so a seat's reply
 * opens with a quote line: that comes off and is given as the message it
 * answered. A mention is an id only Discord can resolve: a seated player's
 * becomes `@seat:7`, anyone else's their part (`@storyteller`), a game role's
 * its name (`@players`), and each is listed. A `!7` somebody typed, which
 * Discord shows as typed unless a seat said it through the bot, is the same
 * mention here, and `!st` the Storytellers'. A custom emoji keeps its name,
 * a copy the bot made taking the name of the emoji it stands for, and is
 * listed with a picture of it.
 */
export const tidy = (names: Names, raw: string): Tidied => {
  const quote = QUOTE.exec(raw);
  const seats = new Set<string>();
  const roles = new Set<string>();
  const emoji = new Map<string, Tidied['emoji'][number]>();

  const pinged = expandPings(quote ? raw.slice(quote[0].length) : raw, (target) => {
    if (!names.seats) return null;
    if (target === 'st') {
      roles.add('storytellers');
      return '@storytellers';
    }
    const seat = names.seats.get(target);
    if (seat === undefined) return null;
    seats.add(seat);
    return `@seat:${target}`;
  });
  const content = pinged.content
    .replace(/<@!?(\d+)>/g, (_, id: string) => {
      const member = names.members.get(id);
      if (!member) return '@someone';
      if (member.role === 'Player' && member.seat && member.number !== null) {
        seats.add(member.seat);
        return `@seat:${member.number}`;
      }
      return `@${member.role.toLowerCase()}`;
    })
    .replace(/<@&(\d+)>/g, (_, id: string) => {
      const role = names.roles.get(id);
      if (role) roles.add(role);
      return `@${role ?? 'role'}`;
    })
    .replace(/<(a?):(\w+):(\d+)>/g, (_, a: string, written: string, id: string) => {
      const source = borrowedSource(written);
      const name = source === null ? written : (names.emoji?.get(source) ?? written);
      emoji.set(name, { name, animated: a === 'a', url: emojiUrl(id, a === 'a') });
      return `:${name}:`;
    });

  return {
    content,
    quoted: quote?.[1] ?? null,
    mentions: { seats: [...seats], roles: [...roles] },
    emoji: [...emoji.values()],
  };
};
