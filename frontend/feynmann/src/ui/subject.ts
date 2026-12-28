// The character a mutation is about, so a picture can stand beside its name.

import type { Mutation, World } from '../engine/types';

export const subjectOf = (before: World, mutation: Mutation | null): string | null => {
  if (!mutation) return null;
  const characterOf = (player: string) => before.players.find((p) => p.id === player)?.character ?? null;
  switch (mutation.type) {
    case 'addPlayer':
    case 'hold':
      return mutation.character;
    case 'release':
      return before.instances.find((x) => x.id === mutation.instance)?.ability ?? null;
    case 'setCharacter':
      return mutation.character;
    case 'act':
    case 'run':
    case 'followUp':
      return before.instances.find((x) => x.id === mutation.instance)?.ability ?? null;
    case 'droison':
      return before.instances.find((x) => x.id === mutation.source)?.ability ?? characterOf(mutation.target);
    case 'endField':
      return (
        before.instances.find((x) => x.id === before.fields.find((f) => f.id === mutation.field)?.source)?.ability ??
        null
      );
    case 'kill':
    case 'revive':
    case 'leave':
    case 'setAlignment':
      return characterOf(mutation.player);
    case 'swapSeats':
      return characterOf(mutation.a);
    case 'nominate':
      return characterOf(mutation.by);
    case 'execute':
      return mutation.player ? characterOf(mutation.player) : null;
    case 'note':
      return mutation.character ?? null;
    case 'clock':
    case 'pick':
    case 'vote':
    case 'checkpoint':
      return null;
  }
};
