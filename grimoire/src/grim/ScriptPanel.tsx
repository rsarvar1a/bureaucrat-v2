import { Fragment, useMemo } from 'react';
import { describe, TEAM_LABEL, type Character } from '@clocktower/characters';
import { jinxesFor, jinxesOwnedBy } from '@clocktower/jinxes';
import { Ability } from '../components/Ability';
import { Kbd, Segmented } from '../components/Controls';
import { Icon } from '../components/Icon';
import { heldIds, nightSheet } from '../game/night';
import { seatLabel, setNight } from '../game/reduce';
import { alignmentOf, groupByTeam, iconsOf } from '../game/script';
import type { Night } from '../game/types';
import { apply } from '../store/games';
import { useKey, useTable } from '../store/hooks';
import { useSettings } from '../store/settings';
import { FloatingPanel } from './FloatingPanel';

/** A reminder with its `*EMPHASIS*` drawn as such. */
const Emphasised = ({ text }: { text: string }) => (
  <>
    {text
      .split('*')
      .map((part, index) =>
        index % 2 ? <strong key={index}>{part}</strong> : <Fragment key={index}>{part}</Fragment>,
      )}
  </>
);

const Picture = ({ character }: { character: Character }) => (
  <Icon sources={iconsOf(character, alignmentOf(character, null))} />
);

const DJINN = 'djinn';
const BOOTLEGGER = 'bootlegger';

/**
 * The script as its sheet reads: each character's picture, its name with the pictures of those it
 * owns a jinx with, and its ability, team by team. The two that carry rules of the script itself
 * come last, out of their teams: the Djinn with every jinx, the Bootlegger with every homebrew rule.
 */
const Characters = () => {
  const { game, script, lookup } = useTable();
  const groups = useMemo(
    () => groupByTeam(script.characters.filter((c) => c.id !== DJINN && c.id !== BOOTLEGGER)),
    [script],
  );
  const jinxes = useMemo(() => jinxesFor(script.characters), [script]);
  const rules = script.bootlegger ?? [];
  const has = (id: string) => script.characters.some((c) => c.id === id);
  const djinn = jinxes.length > 0 || has(DJINN) ? lookup(DJINN) : null;
  const bootlegger = rules.length > 0 || has(BOOTLEGGER) ? lookup(BOOTLEGGER) : null;
  // Who holds what is the Storyteller's to know: nothing is marked while the grimoire is hidden.
  const held = new Set(game.grimShown ? game.seats.map((seat) => seat.character) : []);

  const row = (character: Character) => (
    <li key={character.id} data-held={held.has(character.id) || undefined}>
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
          <Ability text={describe(character).ability ?? '—'} />
        </p>
      </div>
    </li>
  );

  return (
    <div className="script-sheet">
      {groups.map((group) => (
        <section key={group.team} className="team" data-team={group.team}>
          <h3>{TEAM_LABEL[group.team]}</h3>
          <ul className="sheet" style={{ ['--rows' as string]: Math.ceil(group.characters.length / 2) }}>
            {group.characters.map(row)}
          </ul>
        </section>
      ))}
      {djinn && (
        <section className="special">
          <ul className="sheet">{row(djinn)}</ul>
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
      {bootlegger && (
        <section className="special">
          <ul className="sheet">{row(bootlegger)}</ul>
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
  const { game, script, lookup } = useTable();
  // Hidden, nothing is dimmed and nobody is named: which characters are at the table is secret.
  const secret = !game.grimShown;
  const held = useMemo(() => (secret ? [] : heldIds(game)), [game, secret]);
  const sheet = useMemo(() => nightSheet(script, night, held, lookup), [script, night, held, lookup]);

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
                data-absent={(!secret && !entry.marker && !held.includes(entry.id)) || undefined}
              >
                <span className="sheet-icon">
                  {character ? (
                    <Icon sources={iconsOf(character, alignmentOf(character, null))} />
                  ) : entry.emote ? (
                    <Icon sources={[entry.emote]} />
                  ) : null}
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
 */
export const ScriptPanel = () => {
  const { game, script } = useTable();
  const scriptTab = useSettings((state) => state.scriptTab);
  const set = useSettings((state) => state.set);
  const tab: Tab = scriptTab === 'characters' ? 'characters' : game.night;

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
      }
    >
      {tab === 'characters' ? <Characters /> : <NightSheet night={tab} />}
    </FloatingPanel>
  );
};
