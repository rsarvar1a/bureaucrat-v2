/**
 * A Discord id carries its timestamp above the low 22 bits, so none is this
 * small. A bot seat's member id is numbered below it (`Bot.member`) and stands
 * wherever a Discord user id would, without being one.
 */
export const VIRTUAL_LIMIT = 1n << 22n;

/** Whether a member id is a bot's and so has nobody in Discord behind it: never fetch, add, ping or overwrite it. */
export const isVirtual = (member: bigint): boolean => member > 0n && member < VIRTUAL_LIMIT;
