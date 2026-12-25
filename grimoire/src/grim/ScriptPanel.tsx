import { Fragment, useMemo } from 'react';
import { Ability } from '../components/Ability';
import { Kbd, Segmented } from '../components/Controls';
import { Icon } from '../components/Icon';
import { marks, teamStyle } from '../components/paint';
import { hasNight, heldIds, nightSheet } from '../game/night';
import { seatLabel, setNight } from '../game/reduce';
import { groupByTeam } from '../game/script';
import type { Night } from '../game/types';
import { jinxesFor, jinxesOwnedBy } from '../pack/jinxes';
import { alignmentOf, describe, iconsOf, typeLabel } from '../pack/rules';
import type { Character } from '../pack/types';
import { apply } from '../store/games';
import { useKey, usePack, useTable } from '../store/hooks';
import { useSettings } from '../store/settings';
import { FloatingPanel } from './FloatingPanel';

/** A reminder with its `*EMPHASIS*` drawn as such. */
const Emphasised = ({ text }: { text: string }) => (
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

const Picture = ({ character }: { character: Character }) => {
  const pack = usePack();
  return <Icon sources={iconsOf(pack, character, alignmentOf(pack, character, null))} />;
};

/**
 * The script as its sheet reads: each character's picture, its name with the pictures of those it
 * owns a jinx with, and its ability, type by type. Two sections close it: every jinx, and the
 * script's own rules. Where the rulepack names a character that stands for either (`sheet`), that
 * character heads the section and is left out of its type.
 */
const Characters = () => {
  const { game, pack, script, lookup } = useTable();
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
  // Who holds what is the Storyteller's to know: nothing is marked while the grimoire is hidden.
  const held = new Set(game.grimShown ? game.seats.map((seat) => seat.character) : []);
  // A character is dead here when nobody who holds it is alive.
  const dead = new Set([...held].filter((id) => game.seats.every((seat) => seat.character !== id || seat.dead)));

  const row = (character: Character) => (
    <li
      key={character.id}
      {...marks(pack, character)}
      data-held={held.has(character.id) || undefined}
      data-dead={dead.has(character.id) || undefined}
    >
      <span className="sheet-icon">
        <Picture character={character} />
      </span>
      <div>
        <strong>{character.name}</strong>
        <span className="jinxed">
          {jinxesOwnedBy(jinxes, character.id).map((jinx) => {
            const other = lookup(jinx.b);
            return (
              other && (
                <span key={jinx.b} title={`${other.name}: ${jinx.reason}`}>
                  <Picture character={other} />
                </span>
              )
            );
          })}
        </span>
        <p>
          <Ability text={describe(pack, character).ability ?? '—'} />
        </p>
      </div>
    </li>
  );

  return (
    <div className="script-sheet">
      {groups.map((group) => (
        <section key={group.team} className="team" data-team={group.team} style={teamStyle(pack, group.team)}>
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
                    {first && <Picture character={first} />}
                    {second && <Picture character={second} />}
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
const NightSheet = ({ night }: { night: Night }) => {
  const { game, pack, script, lookup } = useTable();
  // Hidden, nothing is dimmed and nobody is named: which characters are at the table is secret.
  const secret = !game.grimShown;
  const held = useMemo(() => (secret ? [] : heldIds(game)), [game, secret]);
  const sheet = useMemo(() => nightSheet(pack, script, night, held, lookup), [pack, script, night, held, lookup]);

  return (
    <>
      {!sheet.ok ? (
        <p className="error">{sheet.reason}</p>
      ) : (
        <ol className="sheet">
          {sheet.entries.map((entry) => {
            const character = entry.marker ? null : lookup(entry.id);
            const seats = secret
              ? []
              : game.seats.map((seat, index) => ({ seat, index })).filter(({ seat }) => seat.character === entry.id);
            return (
              <li
                key={entry.id}
                data-marker={entry.marker || undefined}
                {...marks(pack, character)}
                data-held={seats.length > 0 || undefined}
                data-dead={(seats.length > 0 && seats.every(({ seat }) => seat.dead)) || undefined}
                data-absent={(!secret && !entry.marker && !held.includes(entry.id)) || undefined}
              >
                <span className="sheet-icon">
                  {character ? <Picture character={character} /> : entry.icon ? <Icon sources={[entry.icon]} /> : null}
                </span>
                <div>
                  <strong>{entry.name}</strong>
                  {seats.map(({ seat, index }) => (
                    <span key={seat.id} className="who" data-dead={seat.dead || undefined}>
                      {seatLabel(seat, index)}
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
      )}
    </>
  );
};

type Tab = 'characters' | Night;

/** A tab's name with the key that opens it. */
const tabLabel = (name: string, key: string) => (
  <>
    {name} <Kbd>{key}</Kbd>
  </>
);

/**
 * The right panel: the loaded script as three tabs. The two night tabs are one setting and the
 * game's own `night`, so the tab that is open is always the night the tokens are numbered for.
 * Where there is no night to speak of, it is the characters alone.
 */
export const ScriptPanel = () => {
  const { game, pack, script } = useTable();
  const scriptTab = useSettings((state) => state.scriptTab);
  const set = useSettings((state) => state.set);
  const nights = hasNight(pack, script);
  const tab: Tab = scriptTab === 'characters' || !nights ? 'characters' : game.night;

  const keys = { characters: useKey('sheet.characters'), first: useKey('sheet.first'), other: useKey('sheet.other') };

  const choose = (next: Tab) => {
    set({ scriptTab: next === 'characters' ? 'characters' : 'night' });
    if (next !== 'characters') apply((g) => setNight(g, next), false);
  };

  return (
    <FloatingPanel
      id="right"
      side="right"
      title={script.name ?? 'Custom script'}
      label="Script"
      bar={
        nights ? (
          <div className="panel-tabs">
            <Segmented
              label="Script sheet"
              value={tab}
              onChange={choose}
              options={[
                { value: 'characters', label: tabLabel('Characters', keys.characters) },
                { value: 'first', label: tabLabel('First night', keys.first) },
                { value: 'other', label: tabLabel('Other nights', keys.other) },
              ]}
            />
          </div>
        ) : undefined
      }
    >
      {tab === 'characters' ? <Characters /> : <NightSheet night={tab} />}
    </FloatingPanel>
  );
};
