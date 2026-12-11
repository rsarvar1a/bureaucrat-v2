import { and, asc, eq, inArray, isNull } from 'drizzle-orm';
import { db } from '../utilities/db';
import { Bot } from '../schema/core/bots.sql';

/** Null when the server already has a bot of that name. */
export const insertBot = async (row: { guild: bigint; name: string; tokenHash: string; createdBy: bigint }) => {
  const [inserted] = await db.insert(Bot).values(row).onConflictDoNothing().returning();
  return inserted ?? null;
};

export const getBot = async (id: string) => {
  const [row] = await db.select().from(Bot).where(eq(Bot.id, id));
  return row;
};

/** The bot a token belongs to, unless it has been retired. */
export const getBotByTokenHash = async (tokenHash: string) => {
  const [row] = await db
    .select()
    .from(Bot)
    .where(and(eq(Bot.tokenHash, tokenHash), isNull(Bot.retiredAt)));
  return row;
};

/** A server's bots that may still be put in a game. */
export const listBots = async (guild: bigint) =>
  db
    .select()
    .from(Bot)
    .where(and(eq(Bot.guild, guild), isNull(Bot.retiredAt)))
    .orderBy(asc(Bot.name));

/** Retired ones included: a game they played still names them. */
export const listBotsByMembers = async (members: bigint[]) =>
  members.length === 0 ? [] : db.select().from(Bot).where(inArray(Bot.member, members));

export const setBotToken = async (id: string, tokenHash: string | null) => {
  const [row] = await db.update(Bot).set({ tokenHash }).where(eq(Bot.id, id)).returning();
  return row;
};

export const setBotAvatar = async (id: string, avatar: string | null) => {
  const [row] = await db.update(Bot).set({ avatar }).where(eq(Bot.id, id)).returning();
  return row;
};

export const retireBot = async (id: string) => {
  const [row] = await db.update(Bot).set({ tokenHash: null, retiredAt: new Date() }).where(eq(Bot.id, id)).returning();
  return row;
};
