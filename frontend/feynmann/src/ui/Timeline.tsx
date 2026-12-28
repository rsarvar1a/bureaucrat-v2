// The causal graph on a timeline: a column for each state along the line through the cursor, a lane
// for each player, ability instance and field, and arrows for what causes what. Colours are classes,
// so the theme's light and dark both reach the drawing.

import { useEffect, useRef, useState } from 'react';
import { useCard } from '@shared/ui/Tip';
import { drawn, laneKey, reach } from '../engine/arrows';
import { condense } from '../engine/condense';
import { reading, standing } from '../engine/derive';
import { clockLabel, describe } from '../engine/mutate';
import { line } from '../engine/tree';
import { STORYTELLER, type World } from '../engine/types';
import { characterOf, imageOf, toneColor, typeOf } from '../pack/types';
import { useLayout } from '../layout/store';
import { useStore } from '../store';
import { Art, useCharacterTip } from './Art';
import { subjectOf } from './subject';

const COL = 290,
  CELL_W = 220,
  ROW = 56,
  CELL_H = 40,
  PAD = 36,
  ART = 30;
const clip = (text: string, n: number) => (text.length > n ? text.slice(0, n - 1) + '…' : text);

type Kind = 'player' | 'instance' | 'field';
type Lane = { kind: Kind; id: string; label: string; sub: string; art?: string | null; color?: string };
/** A step of a column, as its heading lists it: where it is on the line, whose it is, what it was. */
type Listed = { number: number; id: string; subject: string | null; what: string };
/** A condensed column: the steps drawn as one, and the clock its last one leaves. */
type Column = { steps: Listed[]; clock: string };
/** The height of a row of the card, and of the rest of it, for stopping short of the window's edge. */
const STEP_ROW = 27,
  STEP_REST = 70;
type Cell = {
  key: string;
  n: number;
  cy: number;
  look: string;
  head: string;
  sub: string;
  changed: boolean;
  chosen: boolean;
  tip: string;
  art?: string | null;
  pick: () => void;
};

export const Timeline = () => {
  const tree = useStore((s) => s.tree),
    pack = useStore((s) => s.pack),
    at = useStore((s) => s.at),
    goto = useStore((s) => s.goto),
    move = useStore((s) => s.move);
  const selected = useStore((s) => s.selected),
    select = useStore((s) => s.select),
    inserting = useStore((s) => s.inserting),
    setInserting = useStore((s) => s.setInserting);
  const [hovered, setHovered] = useState<number | null>(null);
  const [condensed, setCondensed] = useState(() => localStorage.getItem('feynmann.condensed') === 'yes');
  // Arrows are drawn for what is selected only, unless every one is asked for.
  const [everyArrow, setEveryArrow] = useState(() => localStorage.getItem('feynmann.arrows') === 'all');
  // A column is one step, or condensed a run of them; it shows the state its last step leaves.
  const lineIds = line(tree),
    groups = condensed ? condense(lineIds, tree, (id) => at(tree, id)) : lineIds.map((id) => [id]),
    ids = groups.map((group) => group.at(-1)!),
    states = ids.map((id) => at(tree, id)),
    cursorAt = ids.indexOf(tree.cursor);
  // The two labels either side of where a step would go draw apart: while pointed at, and while steps go in there.
  const gap = hovered ?? (inserting && cursorAt + 1 < ids.length ? cursorAt + 1 : null);
  const tip = useCharacterTip(pack);
  // The steps of a condensed column, on a card under its heading: as many as the window has room for.
  const listed = useCard<Column>(
    ({ steps, clock }, room) => {
      const fits = Math.max(4, Math.floor((room - STEP_REST) / STEP_ROW)),
        shown = steps.length > fits ? steps.slice(0, fits - 1) : steps,
        last = steps.at(-1)!;
      return (
        <>
          <div className="steps-top">
            <strong>
              Steps {steps[0]!.number}–{last.number}
            </strong>
            <span className="clock">{clock}</span>
          </div>
          <ol className="steps-list">
            {shown.map((step) => (
              <li key={step.id} className={step === last ? 'last' : undefined}>
                <span className="steps-n">{step.number}</span>
                <span className="steps-who">
                  <Art pack={pack} id={step.subject} size={20} tip={() => undefined} />
                </span>
                <span className="steps-what">{step.what}</span>
              </li>
            ))}
          </ol>
          {shown.length < steps.length && (
            <p className="steps-more">
              and {steps.length - shown.length} more, to step {last.number}
            </p>
          )}
        </>
      );
    },
    { delay: 280, look: 'tip-steps', half: 240, below: true },
  );
  const scroller = useRef<HTMLDivElement>(null),
    bar = useRef<HTMLDivElement>(null),
    board = useRef<HTMLElement>(null),
    rail = useRef<HTMLDivElement>(null);
  // The lanes are scrolled up and down by a bar of their own too, against their names: how tall what
  // it scrolls is, and whether there is anything to scroll.
  const [tall, setTall] = useState({ height: 0, idle: true });
  const followDown = (from: HTMLElement | null, to: HTMLElement | null) => {
    if (from && to && Math.abs(to.scrollTop - from.scrollTop) > 1) to.scrollTop = from.scrollTop;
  };
  const measure = () => {
    const el = board.current;
    if (!el) return;
    const height = el.scrollHeight,
      idle = height <= el.clientHeight + 1;
    setTall((was) => (was.height === height && was.idle === idle ? was : { height, idle }));
  };
  // After every drawing, since lanes come and go with the steps, and when the window or a panel is resized.
  useEffect(measure);
  useEffect(() => {
    const el = board.current;
    if (!el) return;
    const watch = new ResizeObserver(measure);
    watch.observe(el);
    return () => watch.disconnect();
  }, []);
  // The columns are scrolled sideways by a bar of their own, under the toolbar: each follows the other.
  const follow = (from: HTMLDivElement | null, to: HTMLDivElement | null) => {
    if (from && to && Math.abs(to.scrollLeft - from.scrollLeft) > 1) to.scrollLeft = from.scrollLeft;
  };
  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const left = cursorAt * COL;
    if (left < el.scrollLeft || left + COL > el.scrollLeft + el.clientWidth)
      el.scrollTo({ left: Math.max(0, left - el.clientWidth / 2 + COL / 2), behavior: 'smooth' });
  }, [cursorAt, ids.length]);

  // Lanes: everything that exists anywhere along the line, players in the order they first appear.
  const players = new Map<string, World['players'][number]>(),
    instances = new Map<string, World['instances'][number]>(),
    fields = new Map<string, World['fields'][number]>();
  for (const world of states) {
    for (const p of world.players) players.set(p.id, p);
    for (const x of world.instances) instances.set(x.id, x);
    for (const f of world.fields) fields.set(f.id, f);
  }
  const nameOf = (player: string) => (player === STORYTELLER ? 'Storyteller' : (players.get(player)?.name ?? '?')),
    ability = (id: string) => characterOf(pack, id)?.name ?? id;
  const lanes: Lane[] = [];
  for (const p of players.values()) {
    lanes.push({
      kind: 'player',
      id: p.id,
      label: p.name,
      sub: characterOf(pack, p.character)?.name ?? 'no character',
      art: p.character,
      color: toneColor(typeOf(pack, p.character)),
    });
    for (const x of instances.values())
      if (x.holder === p.id)
        lanes.push({
          kind: 'instance',
          id: x.id,
          label: ability(x.ability) + (x.delegate === undefined ? '' : ' (' + x.delegate + ')'),
          sub:
            x.binding === 'printed'
              ? 'printed'
              : x.binding + ' ← ' + ability(instances.get(x.source ?? '')?.ability ?? '?'),
          art: x.ability,
        });
  }
  // What the Storyteller holds (A14): a Fabled or a Loric, and the jinxes in force (J1).
  for (const x of instances.values())
    if (x.holder === STORYTELLER)
      lanes.push({
        kind: 'instance',
        id: x.id,
        label: x.jinx === undefined ? ability(x.ability) : x.jinx.split('/').map(ability).join(' + '),
        sub: x.jinx === undefined ? 'Storyteller' : 'jinx',
        art: x.ability,
      });
  for (const f of fields.values()) {
    const source = f.source ? instances.get(f.source) : undefined;
    lanes.push({
      kind: 'field',
      id: f.id,
      label: 'droison',
      sub:
        (source
          ? source.jinx === undefined
            ? ability(source.ability) + ' (' + nameOf(source.holder) + ')'
            : source.jinx.split('/').map(ability).join(' + ') + ' (jinx)'
          : 'outside') +
        ' → ' +
        (f.target.kind === 'player'
          ? nameOf(f.target.id)
          : f.target.kind === 'players'
            ? f.target.ids.map(nameOf).join(', ')
            : 'the ' + ability(f.target.character)),
      art: source?.ability,
    });
  }
  const rowOf = new Map(lanes.map((lane, n) => [lane.kind + ':' + lane.id, n]));
  const y = (kind: Kind, id: string) => (rowOf.get(kind + ':' + id) ?? 0) * ROW + (ROW - CELL_H) / 2;
  const x = (n: number) => PAD + n * COL,
    width = x(ids.length) + 10,
    height = Math.max(ROW, lanes.length * ROW);

  // An arrow is drawn where it begins or ends at something of the selection's own; away from the
  // state the cursor is on it is drawn faint.
  const own = reach(selected, instances.values(), fields.values());
  const arrow = (from: string, to: string, n: number, node: (far: string) => React.ReactNode) => {
    if (drawn(own, from, to, everyArrow)) over.push(node(everyArrow || n === cursorAt ? '' : ' far'));
  };
  const under: React.ReactNode[] = [],
    cells: Cell[] = [],
    over: React.ReactNode[] = [];
  const link = (key: string, n: number, cy: number, look: string) => {
    if (n > 0)
      under.push(
        <line
          key={key}
          className={'link ' + look}
          x1={x(n - 1) + CELL_W}
          x2={x(n)}
          y1={cy + CELL_H / 2}
          y2={cy + CELL_H / 2}
        />,
      );
  };

  states.forEach((world, n) => {
    const r = reading(world),
      prev = n > 0 ? states[n - 1]! : null,
      pr = prev ? reading(prev) : null,
      id = ids[n]!;
    const pick = (kind: Kind, what: string) => () => {
      goto(id);
      select({ kind, id: what });
    };
    const isPicked = (kind: Kind, what: string) =>
      selected?.kind === kind && selected.id === what && id === tree.cursor;
    for (const p of world.players) {
      const by = r.droisoners(p.id),
        before = prev?.players.find((q) => q.id === p.id),
        cy = y('player', p.id),
        wasBy = before && pr ? pr.droisoners(p.id).length > 0 : false;
      if (before) link('l' + id + p.id, n, cy, 'pl');
      cells.push({
        key: 'p' + id + p.id,
        n,
        cy,
        look: 'pl ' + (by.length > 0 ? 'droisoned' : p.alive ? 'alive' : 'dead'),
        head: (p.alive ? 'alive' : 'dead') + (by.length > 0 ? ' · droisoned' : ''),
        sub: (characterOf(pack, p.character)?.name ?? 'no character') + (p.alignment ? ' · ' + p.alignment : ''),
        changed:
          !before ||
          before.alive !== p.alive ||
          wasBy !== by.length > 0 ||
          before.character !== p.character ||
          before.alignment !== p.alignment,
        chosen: isPicked('player', p.id),
        tip: p.name,
        art: p.character,
        pick: pick('player', p.id),
      });
    }
    for (const inst of world.instances) {
      const now = standing(world, r, inst),
        old = prev?.instances.find((i) => i.id === inst.id),
        was = old && prev && pr ? standing(prev, pr, old) : null,
        cy = y('instance', inst.id);
      if (now.state === 'gone' && (!was || was.state === 'gone')) continue;
      if (was && was.state !== 'gone') link('l' + id + inst.id, n, cy, 'st ' + was.state);
      const called = now.state === 'gone' || now.state === 'husk' || r.presents(inst.id);
      cells.push({
        key: 'x' + id + inst.id,
        n,
        cy,
        look: 'st ' + now.state,
        head: now.state + (inst.spent ? ' · spent' : '') + (called ? '' : ' · not called'),
        sub: now.why,
        changed: !was || was.state !== now.state || (old?.spent ?? false) !== inst.spent,
        chosen: isPicked('instance', inst.id),
        tip: ability(inst.ability) + ': ' + now.why,
        art: inst.ability,
        pick: pick('instance', inst.id),
      });
      now.causes.forEach((cause, k) => {
        const sy = y(cause.kind, cause.id) + CELL_H / 2,
          ty = cy + CELL_H / 2,
          ex = x(n) + CELL_W,
          bulge = 22 + k * 10 + Math.min(34, Math.abs(ty - sy) / 7);
        arrow(laneKey(cause.kind, cause.id), laneKey('instance', inst.id), n, (far) => (
          <path
            key={'c' + id + inst.id + k}
            className={'cause' + far}
            d={
              'M' +
              ex +
              ' ' +
              sy +
              'C' +
              (ex + bulge) +
              ' ' +
              sy +
              ' ' +
              (ex + bulge) +
              ' ' +
              ty +
              ' ' +
              (ex + 2) +
              ' ' +
              ty
            }
            markerEnd="url(#cause)"
          />
        ));
      });
    }
    const inForce = new Set(world.active),
      wasInForce = new Set(prev?.active ?? []);
    for (const f of world.fields) {
      if (!r.live(f)) continue;
      const on = inForce.has(f.id),
        had = prev?.fields.find((e) => e.id === f.id),
        hadLive = had && pr ? pr.live(had) : false,
        cy = y('field', f.id);
      if (hadLive) link('l' + id + f.id, n, cy, 'fd ' + (wasInForce.has(f.id) ? 'on' : 'off'));
      cells.push({
        key: 'f' + id + f.id,
        n,
        cy,
        look: 'fd ' + (on ? 'on' : 'off'),
        head: on ? 'in force' : 'live, not in force',
        sub: f.until
          ? 'until ' + f.until.point + (f.until.count > 1 ? ' ×' + f.until.count : '')
          : f.source
            ? 'while its source functions'
            : 'until ended',
        changed: !hadLive || wasInForce.has(f.id) !== on,
        chosen: isPicked('field', f.id),
        tip: on ? 'In force (A9).' : 'Live, but its source does not function and no ring sustains it (A9).',
        art: world.instances.find((i) => i.id === f.source)?.ability,
        pick: pick('field', f.id),
      });
      const bx = x(n) - 2,
        fy = cy + CELL_H / 2;
      if (on)
        r.targets(f).forEach((target, k) => {
          const ty = y('player', target) + CELL_H / 2;
          arrow(laneKey('field', f.id), laneKey('player', target), n, (far) => (
            <path
              key={'t' + id + f.id + k}
              className={'hit' + far}
              d={'M' + bx + ' ' + fy + 'C' + (bx - 28) + ' ' + fy + ' ' + (bx - 28) + ' ' + ty + ' ' + bx + ' ' + ty}
              markerEnd="url(#field)"
            />
          ));
        });
      if (f.source && r.instantiated(f.source)) {
        const sy = y('instance', f.source) + CELL_H / 2;
        arrow(laneKey('instance', f.source), laneKey('field', f.id), n, (far) => (
          <path
            key={'s' + id + f.id}
            className={'from' + (on ? '' : ' off') + far}
            d={'M' + bx + ' ' + sy + 'C' + (bx - 14) + ' ' + sy + ' ' + (bx - 14) + ' ' + fy + ' ' + bx + ' ' + fy}
            markerEnd="url(#field)"
          />
        ));
      }
    }
  });

  const draw = (cell: Cell) => {
    const picture = imageOf(pack, cell.art ?? null),
      named = characterOf(pack, cell.art ?? null),
      cx = x(cell.n) + CELL_W - ART / 2 - 6,
      cyc = cell.cy + CELL_H / 2;
    return (
      <g
        key={cell.key}
        className={'cell ' + cell.look + (cell.changed ? ' changed' : '') + (cell.chosen ? ' chosen' : '')}
        onClick={cell.pick}
        onContextMenu={(e) => {
          e.preventDefault();
          cell.pick();
          useLayout.getState().openPalette(useStore.getState().selected);
        }}
      >
        <title>{cell.tip}</title>
        <rect className="box" x={x(cell.n)} y={cell.cy} width={CELL_W} height={CELL_H} rx={8} />
        <text className="head-text" x={x(cell.n) + 10} y={cell.cy + 16}>
          {cell.head}
        </text>
        <text className="sub-text" x={x(cell.n) + 10} y={cell.cy + 31}>
          {clip(cell.sub, named ? 30 : 36)}
        </text>
        {named && (
          <g {...tip.over(named)}>
            <circle
              className="face"
              cx={cx}
              cy={cyc}
              r={ART / 2}
              style={{ stroke: toneColor(typeOf(pack, named.id)) }}
            />
            {picture ? (
              <image href={picture} x={cx - ART / 2 + 2} y={cyc - ART / 2 + 2} width={ART - 4} height={ART - 4} />
            ) : (
              <text className="initial" x={cx} y={cyc + 5} textAnchor="middle">
                {named.name.slice(0, 1)}
              </text>
            )}
          </g>
        )}
      </g>
    );
  };

  return (
    <>
      <div className="hbar" ref={bar} aria-hidden="true" onScroll={() => follow(bar.current, scroller.current)}>
        <div style={{ width }} />
      </div>
      <div className="board">
        <div
          className="vbar"
          ref={rail}
          aria-hidden="true"
          data-idle={tall.idle || undefined}
          onScroll={() => followDown(rail.current, board.current)}
        >
          <div style={{ height: tall.height }} />
        </div>
        <section className="timeline" ref={board} onScroll={() => followDown(board.current, rail.current)}>
          <div className="gutter">
            <div className="gutter-head">
              <span>{lanes.length === 0 ? '' : 'Lanes'}</span>
              <button
                data-action="condense"
                aria-pressed={condensed}
                title="Draw consecutive steps as one column wherever no lane changes twice among them"
                onClick={() => {
                  localStorage.setItem('feynmann.condensed', condensed ? 'no' : 'yes');
                  setCondensed(!condensed);
                }}
              >
                {condensed ? '⇤⇥ Every step' : '⇥⇤ Condense'}
              </button>
              <button
                data-action="arrows"
                aria-pressed={everyArrow}
                title={
                  everyArrow
                    ? 'Every arrow is drawn. Press to draw only those of what is selected'
                    : 'Arrows are drawn for what is selected: a player, an ability or a field. Press to draw every arrow'
                }
                onClick={() => {
                  localStorage.setItem('feynmann.arrows', everyArrow ? 'selected' : 'all');
                  setEveryArrow(!everyArrow);
                }}
              >
                {everyArrow ? '↝ All' : '↝ Selected'}
              </button>
            </div>
            {lanes.map((lane) => (
              <div
                key={lane.kind + lane.id}
                className={'lane' + (selected?.kind === lane.kind && selected.id === lane.id ? ' picked' : '')}
                data-kind={lane.kind}
                style={lane.color ? { borderLeftColor: lane.color } : undefined}
                onClick={() => select({ kind: lane.kind, id: lane.id })}
                onContextMenu={(e) => {
                  e.preventDefault();
                  select({ kind: lane.kind, id: lane.id });
                  useLayout.getState().openPalette({ kind: lane.kind, id: lane.id });
                }}
              >
                <Art pack={pack} id={lane.art} size={lane.kind === 'player' ? 38 : 32} tip={tip.over} />
                <div>
                  <b>{lane.label}</b>
                  <span>{lane.sub}</span>
                </div>
              </div>
            ))}
          </div>
          <div className="scroll" ref={scroller} onScroll={() => follow(scroller.current, bar.current)}>
            <div className="heads" style={{ width }}>
              {ids.slice(1).map((id, k) => {
                // Between two steps: pressing it means the next thing done goes in here.
                const n = k + 1,
                  on = inserting && n === cursorAt + 1;
                return (
                  <button
                    key={'gap' + id}
                    className={'gap-add' + (on ? ' on' : '')}
                    style={{ left: x(n) - 27 }}
                    title={on ? 'Steps go in here. Press to stop.' : 'Insert a step here'}
                    aria-label="Insert a step here"
                    aria-pressed={on}
                    onPointerEnter={() => setHovered(n)}
                    onPointerLeave={() => setHovered(null)}
                    onClick={() => {
                      goto(ids[n - 1]!);
                      setInserting(!on);
                    }}
                  >
                    +
                  </button>
                );
              })}
              {groups.map((group, n) => {
                const id = ids[n]!,
                  first = tree.nodes[group[0]!]!,
                  parent = first.parent ? tree.nodes[first.parent]! : null,
                  world = states[n]!,
                  from = lineIds.indexOf(first.id);
                const variations = parent ? parent.children.length : 1,
                  which = parent ? parent.children.indexOf(first.id) + 1 : 1;
                // What each step of the column was, against the state it was made in.
                const every = group.map((step, i): Listed => {
                  const node = tree.nodes[step]!,
                    number = from + i;
                  if (!node.parent || !node.mutation) return { number, id: step, subject: null, what: 'start' };
                  const before = at(tree, node.parent);
                  return {
                    number,
                    id: step,
                    subject: subjectOf(before, node.mutation),
                    what: describe(before, node.mutation, pack),
                  };
                });
                const steps = every.filter((step) => tree.nodes[step.id]!.mutation),
                  several = group.length > 1;
                return (
                  <div
                    key={id}
                    className={'head' + (id === tree.cursor ? ' cursor' : '') + (n > cursorAt ? ' ahead' : '')}
                    style={{
                      left: x(n) - 12,
                      width: COL - 8,
                      transform: gap === null ? undefined : 'translateX(' + (n < gap ? -9 : 9) + 'px)',
                    }}
                    onClick={() => goto(id)}
                    data-steps={several ? group.length : undefined}
                    {...(several ? listed.over({ steps: every, clock: clockLabel(world) }) : undefined)}
                  >
                    <div className="head-top">
                      <b>{group.length > 1 ? from + '–' + (from + group.length - 1) : from}</b>
                      <span className="clock">{clockLabel(world)}</span>
                      {tree.nodes[id]!.mutation?.type === 'checkpoint' && (
                        <span
                          className={'owed' + (world.residual.length === 0 ? ' none' : '')}
                          title={world.residual.join('\n')}
                        >
                          {world.residual.length === 0 ? '✓ accounted for' : world.residual.length + ' unexplained'}
                        </span>
                      )}
                      {variations > 1 && (
                        <span className="vary" onClick={(e) => e.stopPropagation()}>
                          <button
                            onClick={() => {
                              goto(first.id);
                              move('previous');
                            }}
                            title="Previous variation (↑)"
                          >
                            ‹
                          </button>
                          {which}/{variations}
                          <button
                            onClick={() => {
                              goto(first.id);
                              move('next');
                            }}
                            title="Next variation (↓)"
                          >
                            ›
                          </button>
                        </span>
                      )}
                    </div>
                    <div className="head-what" title={several ? undefined : world.log.join('\n')}>
                      {steps.length > 1 ? (
                        <>
                          <b className="count">{steps.length} steps</b>
                          {steps.slice(0, 6).map((step) => (
                            <Art key={step.id} pack={pack} id={step.subject} size={18} tip={() => undefined} />
                          ))}
                          <span>{steps.map((step) => step.what).join(' · ')}</span>
                        </>
                      ) : (
                        <>
                          <Art pack={pack} id={steps[0]?.subject} size={20} tip={tip.over} />
                          <span>{steps[0]?.what ?? 'start'}</span>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
            {lanes.length > 0 && (
              <svg width={width} height={height}>
                <defs>
                  <marker
                    id="field"
                    viewBox="0 0 10 10"
                    refX="9"
                    refY="5"
                    markerWidth="7"
                    markerHeight="7"
                    orient="auto"
                  >
                    <path className="tip-field" d="M0 0L10 5L0 10z" />
                  </marker>
                  <marker
                    id="cause"
                    viewBox="0 0 10 10"
                    refX="9"
                    refY="5"
                    markerWidth="6"
                    markerHeight="6"
                    orient="auto"
                  >
                    <path className="tip-cause" d="M0 0L10 5L0 10z" />
                  </marker>
                </defs>
                {lanes.map((lane, n) => (
                  <rect
                    key={lane.kind + lane.id}
                    className={'band ' + lane.kind}
                    x={0}
                    y={n * ROW}
                    width={width}
                    height={ROW}
                  />
                ))}
                {cursorAt >= 0 && <rect className="now" x={x(cursorAt) - 12} y={0} width={COL - 8} height={height} />}
                {under}
                {cells.map(draw)}
                {over}
                {cursorAt + 1 < ids.length && (
                  <rect className="veil" x={x(cursorAt + 1) - 12} y={0} width={width} height={height} />
                )}
              </svg>
            )}
          </div>
        </section>
      </div>
      {tip.card}
      {listed.card}
    </>
  );
};
