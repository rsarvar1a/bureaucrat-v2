import { useState, type ReactNode } from 'react';
import { describe, TEAM_LABEL, type Character } from '@clocktower/characters';
import type { TeamGroup } from '../game/script';
import { Token } from './Token';

type Props = {
  groups: TeamGroup[];
  /** Whether a character is picked, or how many of it are. */
  picked?: (character: Character) => number | boolean;
  onPick: (character: Character, event: { shift: boolean }) => void;
  /** What stands beside a team's name: a count, say. */
  heading?: (group: TeamGroup) => ReactNode;
  search?: boolean;
  size?: number;
};

/** Tokens to choose from, grouped by team, with the ability on hover and an optional filter. */
export const CharacterGrid = ({ groups, picked, onPick, heading, search, size = 76 }: Props) => {
  const [query, setQuery] = useState('');
  const needle = query.trim().toLowerCase();
  const shown = needle
    ? groups
        .map((group) => ({
          ...group,
          characters: group.characters.filter((c) => c.name.toLowerCase().includes(needle)),
        }))
        .filter((group) => group.characters.length > 0)
    : groups;

  return (
    <div className="grid-wrap">
      {search && (
        <input
          className="search"
          type="search"
          placeholder="Filter by name"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      )}
      {shown.map((group) => (
        <section key={group.team} className="team" data-team={group.team}>
          <h3>
            {TEAM_LABEL[group.team]}
            {heading && <span className="team-count">{heading(group)}</span>}
          </h3>
          <div className="token-grid">
            {group.characters.map((character) => {
              const count = picked?.(character) ?? false;
              const info = describe(character);
              return (
                <button
                  key={character.id}
                  className="token-button"
                  data-picked={!!count || undefined}
                  title={info.ability ?? character.name}
                  onClick={(event) => onPick(character, { shift: event.shiftKey })}
                  onContextMenu={(event) => {
                    event.preventDefault();
                    onPick(character, { shift: true });
                  }}
                >
                  <Token
                    character={character}
                    size={size}
                    setup={info.setup}
                    badge={typeof count === 'number' && count > 1 ? `×${count}` : undefined}
                  />
                </button>
              );
            })}
          </div>
        </section>
      ))}
      {shown.length === 0 && <p className="muted">Nothing matches.</p>}
    </div>
  );
};
