// The script as its sheet reads, and a night's order, drawn once for both sites. Each says how its
// own rulepack pictures a character and who is at its table; nothing here knows either.

import { Fragment, useMemo, useState, type CSSProperties } from 'react';
import { jinxesFor, jinxesOwnedBy } from './jinxes';
import { nightSheet, type Night } from './night';
import { abilityOf, groupByTeam, typeLabel, type Lookup } from './rules';
import type { Character, ParsedScript, SheetPack } from './types';

/**
 * An ability as it is written everywhere: its `[setup text]` in bold. A `b` and not a `strong`,
 * which is what a name is and is styled as one wherever it stands: this is only its sentence, heavier.
 */
export const Ability = ({ text }: { text: string }) => (
  <>
    {text.split(/(\[[^\]]*\])/).map((part, index) =>
      index % 2 ? (
        <b key={index} className="stress">
          {part}
        </b>
      ) : (
        <Fragment key={index}>{part}</Fragment>
      ),
    )}
  </>
);

/** A reminder with its `*EMPHASIS*` drawn as such. */
export const Emphasised = ({ text }: { text: string }) => (
  <>
    {text.split('*').map((part, index) =>
      index % 2 ? (
        <b key={index} className="stress">
          {part}
        </b>
      ) : (
        <Fragment key={index}>{part}</Fragment>
      ),
    )}
  </>
);

const Chain = ({ sources }: { sources: string[] }) => {
  const [at, setAt] = useState(0);
  const source = sources[at];
  if (!source) return null;
  return <img className="icon" src={source} alt="" draggable={false} onError={() => setAt(at + 1)} />;
};

/** A character's picture: the first of `sources` that loads, or nothing. Each is an address. */
export const Icon = ({ sources }: { sources: string[] }) => <Chain key={sources.join('|')} sources={sources} />;

/** Whoever holds a character at the table: what to call them, and whether they are dead. */
export type Holder = { key: string; label: string; dead: boolean };

/** The table, as far as a sheet marks it: every character at it (extras included), and who sits as each. */
export type Table = { held: readonly string[]; seated: (id: string) => Holder[] };

export type SheetProps = {
  pack: SheetPack;
  script: ParsedScript;
  lookup: Lookup;
  /** Where a character's picture is, as addresses, best first. */
  pictures: (character: Character) => string[];
  /** What a type's section is styled with (its colour). */
  teamStyle?: (team: string) => CSSProperties | undefined;
  /** Attributes that say what a character is, for a stylesheet to key on. */
  marks?: (character: Character | null) => Record<string, string | true | undefined>;
  /** Null while who holds what is not to be shown: nothing is marked and nobody is named. */
  table: Table | null;
  /** Pressing a character that is at the table. */
  onPick?: (id: string) => void;
};

const NO_MARKS = {};

/**
 * Each character's picture, its name with the pictures of those it owns a jinx with, and its
 * ability, type by type. Two sections close it: every jinx, and the script's own rules. Where the
 * rulepack names a character that stands for either (`sheet`), that character heads the section
 * and is left out of its type.
 */
export const CharacterSheet = ({ pack, script, lookup, pictures, teamStyle, marks, table, onPick }: SheetProps) => {
  const jinxHead = pack.sheet?.jinxes;
  const rulesHead = pack.sheet?.rules;
  const groups = useMemo(
    () =>
      groupByTeam(
        pack,
        script.characters.filter((c) => c.id !== jinxHead && c.id !== rulesHead),
      ),
    [pack, script, jinxHead, rulesHead],
  );
  const jinxes = useMemo(() => jinxesFor(pack, script.characters), [pack, script]);
  const rules = script.rules ?? [];
  const has = (id: string) => script.characters.some((c) => c.id === id);
  const jinxer = jinxHead && (jinxes.length > 0 || has(jinxHead)) ? lookup(jinxHead) : null;
  const ruler = rulesHead && (rules.length > 0 || has(rulesHead)) ? lookup(rulesHead) : null;

  const row = (character: Character) => {
    const seated = table?.seated(character.id) ?? [];
    return (
      <li
        key={character.id}
        {...(marks?.(character) ?? NO_MARKS)}
        data-held={seated.length > 0 || undefined}
        // A character is dead here when nobody who holds it is alive.
        data-dead={(seated.length > 0 && seated.every((holder) => holder.dead)) || undefined}
        data-pick={(onPick && seated.length > 0) || undefined}
        onClick={onPick && seated.length > 0 ? () => onPick(character.id) : undefined}
      >
        <span className="sheet-icon">
          <Icon sources={pictures(character)} />
        </span>
        <div>
          <strong>{character.name}</strong>
          <span className="jinxed">
            {jinxesOwnedBy(jinxes, character.id).map((jinx) => {
              const other = lookup(jinx.b);
              return (
                other && (
                  <span key={jinx.b} title={`${other.name}: ${jinx.reason}`}>
                    <Icon sources={pictures(other)} />
                  </span>
                )
              );
            })}
          </span>
          <p>
            <Ability text={abilityOf(pack, character) ?? '—'} />
          </p>
        </div>
      </li>
    );
  };

  return (
    <div className="script-sheet">
      {groups.map((group) => (
        <section key={group.team} className="team" data-team={group.team} style={teamStyle?.(group.team)}>
          <h3>{typeLabel(pack, group.team)}</h3>
          <ul className="sheet" style={{ ['--rows' as string]: Math.ceil(group.characters.length / 2) }}>
            {group.characters.map(row)}
          </ul>
        </section>
      ))}
      {(jinxer || jinxes.length > 0) && (
        <section className="special">
          {jinxer ? <ul className="sheet">{row(jinxer)}</ul> : <h3>Jinxes</h3>}
          <ul className="sheet jinxes">
            {jinxes.map((jinx) => {
              const first = lookup(jinx.a);
              const second = lookup(jinx.b);
              return (
                <li key={`${jinx.a}+${jinx.b}`} title={`${first?.name ?? jinx.a} & ${second?.name ?? jinx.b}`}>
                  <span className="sheet-icon pair">
                    {first && <Icon sources={pictures(first)} />}
                    {second && <Icon sources={pictures(second)} />}
                  </span>
                  <p>{jinx.reason}</p>
                </li>
              );
            })}
          </ul>
        </section>
      )}
      {(ruler || rules.length > 0) && (
        <section className="special">
          {ruler ? <ul className="sheet">{row(ruler)}</ul> : <h3>Rules of this script</h3>}
          <ul className="rules">
            {rules.map((rule, index) => (
              <li key={index}>{rule}</li>
            ))}
          </ul>
        </section>
      )}
      {script.characters.length === 0 && <p className="muted">This script has no characters.</p>}
    </div>
  );
};

/**
 * One night's sheet: who wakes, in order, and what the Storyteller does for each. It is always the
 * whole script's, with the characters nobody holds dimmed.
 */
export const NightSheet = ({
  pack,
  script,
  lookup,
  pictures,
  marks,
  table,
  onPick,
  night,
}: SheetProps & { night: Night }) => {
  const held = table?.held;
  const sheet = useMemo(() => nightSheet(pack, script, night, held ?? [], lookup), [pack, script, night, held, lookup]);
  if (!sheet.ok) return <p className="error">{sheet.reason}</p>;
  return (
    <ol className="sheet">
      {sheet.entries.map((entry) => {
        const character = entry.marker ? null : lookup(entry.id);
        const seated = table && !entry.marker ? table.seated(entry.id) : [];
        return (
          <li
            key={entry.id}
            data-marker={entry.marker || undefined}
            {...(marks?.(character) ?? NO_MARKS)}
            data-held={seated.length > 0 || undefined}
            data-dead={(seated.length > 0 && seated.every((holder) => holder.dead)) || undefined}
            data-absent={(!!table && !entry.marker && !table.held.includes(entry.id)) || undefined}
            data-pick={(onPick && seated.length > 0) || undefined}
            onClick={onPick && seated.length > 0 ? () => onPick(entry.id) : undefined}
          >
            <span className="sheet-icon">
              {character ? <Icon sources={pictures(character)} /> : entry.icon ? <Icon sources={[entry.icon]} /> : null}
            </span>
            <div>
              <strong>{entry.name}</strong>
              {seated.map((holder) => (
                <span key={holder.key} className="who" data-dead={holder.dead || undefined}>
                  {holder.label}
                </span>
              ))}
              <p>
                <Emphasised text={entry.reminder} />
              </p>
            </div>
          </li>
        );
      })}
    </ol>
  );
};
