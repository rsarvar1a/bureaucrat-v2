import type { SignupMode } from '../views/queue/signup-mode';

export type SignupRole = 'Player' | 'Storyteller' | 'Kibitzer';

/** The three columns of `GameSettings` this reads and writes. */
export type SignupModeColumns = {
  playerSignups: SignupMode;
  kibitzerSignups: SignupMode;
  storytellerSignups: SignupMode;
};

const COLUMN: Record<SignupRole, keyof SignupModeColumns> = {
  Player: 'playerSignups',
  Kibitzer: 'kibitzerSignups',
  Storyteller: 'storytellerSignups',
};

/** A co-Storyteller is always vetted, so `open` is not on offer for the role. */
export const modesFor = (role: SignupRole): SignupMode[] =>
  role === 'Storyteller' ? ['applications', 'closed'] : ['open', 'applications', 'closed'];

const allowed = (role: SignupRole, mode: SignupMode): SignupMode =>
  modesFor(role).includes(mode) ? mode : 'applications';

export const signupModeOf = (settings: SignupModeColumns, role: SignupRole): SignupMode =>
  allowed(role, settings[COLUMN[role]]);

/** The mode a press on the role's button moves to: the next on offer, round again at the end. */
export const nextSignupMode = (role: SignupRole, current: SignupMode): SignupMode => {
  const modes = modesFor(role);
  return modes[(modes.indexOf(allowed(role, current)) + 1) % modes.length]!;
};

export const signupModePatch = (role: SignupRole, mode: SignupMode): Partial<SignupModeColumns> => ({
  [COLUMN[role]]: allowed(role, mode),
});

/** A claimed entry's one mode, spread over the game's roles. */
export const modesFromEntry = (mode: SignupMode): SignupModeColumns => ({
  playerSignups: mode,
  kibitzerSignups: mode,
  storytellerSignups: allowed('Storyteller', mode),
});

/** A withdrawn game's modes, folded back into an entry's one: how its Players signed up. */
export const entryModeFrom = (settings: SignupModeColumns): SignupMode => signupModeOf(settings, 'Player');
