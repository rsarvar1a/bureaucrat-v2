import type { Client } from 'discord.js';
import { getGame } from '../../../drizzle/games';
import { updateGameSettings } from '../../../drizzle/game-settings';
import { missingVoicePermissions } from './hydra/relay';
import { PRESETS, speaksForSeats, type PresetKey } from './presets';

type GameRow = NonNullable<Awaited<ReturnType<typeof getGame>>>;

export type PresetOutcome =
  | { ok: true }
  | { ok: false; reason: 'started' }
  | { ok: false; reason: 'permissions'; missing: string[] };

/**
 * Writes a preset's settings over a game's. Only before Start: a running game
 * has threads, dens and overwrites built on the settings it started with, and
 * those are changed one setting at a time, each catching the game up.
 */
export const applyPreset = async (client: Client, game: GameRow, key: PresetKey): Promise<PresetOutcome> => {
  if (game.state !== 'signups') return { ok: false, reason: 'started' };
  if (speaksForSeats(key)) {
    const missing = await missingVoicePermissions(client, game);
    if (missing.length > 0) return { ok: false, reason: 'permissions', missing };
  }
  await updateGameSettings(game.id, { ...PRESETS[key], preset: key });
  return { ok: true };
};
