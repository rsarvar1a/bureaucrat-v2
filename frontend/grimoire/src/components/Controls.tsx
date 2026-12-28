import { Segmented, type Option } from '@shared/ui/Controls';
import { lifeOf, setAlignment, setLife, type Life } from '../game/reduce';
import type { Alignment, Seat } from '../game/types';
import { apply } from '../store/games';

const LIVES: Option<Life>[] = [
  { value: 'alive', label: 'Alive' },
  { value: 'dead', label: 'Dead' },
  { value: 'spent', label: 'Dead, vote used' },
];

export const LifeControl = ({ seat }: { seat: Seat }) => (
  <Segmented
    label="Alive or dead"
    options={LIVES}
    value={lifeOf(seat)}
    onChange={(life) => apply((game) => setLife(game, seat.id, life))}
  />
);

const ALIGNMENTS: Option<Alignment | null>[] = [
  { value: null, label: 'Default' },
  { value: 'good', label: 'Good' },
  { value: 'evil', label: 'Evil' },
];

export const AlignmentControl = ({ seat }: { seat: Seat }) => (
  <Segmented
    label="Alignment"
    options={ALIGNMENTS}
    value={seat.alignment}
    onChange={(alignment) => apply((game) => setAlignment(game, seat.id, alignment))}
  />
);

export { Field, Kbd, Segmented } from '@shared/ui/Controls';
