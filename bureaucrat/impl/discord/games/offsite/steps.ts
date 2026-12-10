/**
 * The two halves of archiving a channel that is already filed, decided over
 * its game's exports alone. Reading (`/archives read`) puts a game's
 * messages into the record, which is all `/stats messages` needs; writing
 * (`/archives offsite sync`) copies what has been read into an off-server
 * archive and never reads Discord itself. Pure.
 */

export type ExportLike = {
  id: string;
  destination: string | null;
  state: 'reading' | 'read' | 'copying' | 'copied' | 'failed';
};

/** A read another export can be cloned from (`readSiblingOf`), or the stats counted from. */
export const isRead = (exp: ExportLike): boolean => exp.state !== 'reading' && exp.state !== 'failed';

export type ReadStep = 'read' | 'running' | 'start';

/** Whether a game still has to be read: not once any of its exports has been, whichever destination that was for. */
export const readStep = (exports: ExportLike[]): ReadStep =>
  exports.some(isRead) ? 'read' : exports.some((exp) => exp.state === 'reading') ? 'running' : 'start';

export type WriteStep =
  /** Nothing has read the game: `/archives read` comes first. */
  | 'unread'
  /** Being read or copied now. */
  | 'running'
  /** There already; `private` when it is owed the private threads it left out. */
  | 'copied'
  | 'private'
  /** Queue the copy, or carry on with one that stopped. */
  | 'start'
  /** Its own read never finished but another export's did: begin again from that one. */
  | 'restart';

/**
 * What a sync does with one game for one destination. `stage` is where the
 * destination's own failed export would pick up (`stageOf`), needed only for
 * one that failed.
 */
export const writeStep = (
  exports: ExportLike[],
  destination: string,
  owedPrivate: boolean,
  stage: 'reading' | 'copying' | 'read' | null,
): WriteStep => {
  const own = exports.find((exp) => exp.destination === destination);
  const elsewhere = exports.some((exp) => exp !== own && isRead(exp));

  if (own?.state === 'copied') return owedPrivate ? 'private' : 'copied';
  if (own?.state === 'reading' || own?.state === 'copying') return 'running';
  if (own?.state === 'read') return 'start';
  if (own?.state === 'failed' && stage !== 'reading') return 'start';
  if (!elsewhere) return 'unread';
  return own ? 'restart' : 'start';
};
