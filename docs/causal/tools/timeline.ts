// Draws each proposition as a causal graph on a horizontally scrolling timeline: one column per
// tick, one lane per player, instance and field, then what happens at each tick and the record so
// far. Run from the repository root:
//   bun docs/causal/tools/timeline.ts
// It reads the same hand-transcribed table as snapshots.ts. Causal arrows are derived from the
// table: a field to its target, a bound instance to its source, whatever a state's reason names, and
// each kill, nomination, choice or change that says whom it is from and to.

import { EVENT, KIND, LOOK, OUTCOME, SPECS, kindOf, loose, recordAt, type FieldKind, type Happening, type Spec, type State, type Tick } from './snapshots';

const GUTTER = 230, COL = 360, CELL_W = 250, ROW = 58, CELL_H = 40, HEAD = 96, CAUSE = '#3a3226', LINE = 16, WRAP = 54, WRAP_MONO = 42;
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const clip = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1) + '…' : s);
const wrap = (text: string, n: number): string[] => {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(' ')) {
    if (line && (line + ' ' + word).length > n) { lines.push(line); line = word; } else line = line ? line + ' ' + word : word;
  }
  if (line) lines.push(line);
  return lines;
};
/** An event as it is read: its words, and how a kill ended. */
const said = (event: Happening): string => event[1] + (event[0] === 'kill' && event[4] ? ' → ' + OUTCOME[event[4]] : '');
const eventLines = (tick: Tick): { kind: Happening[0]; lines: string[] }[] => (tick.events ?? []).map((event) => ({ kind: event[0], lines: wrap(EVENT[event[0]].word + ' · ' + said(event), WRAP) }));

type Lane = { kind: 'player' | 'instance' | 'field'; key: string; label: string; sub: string; colour?: string };

const lanesOf = (spec: Spec): Lane[] => {
  const lanes: Lane[] = [];
  for (const player of spec.players) {
    lanes.push({ kind: 'player', key: player, label: player, sub: 'player' });
    for (const [name, ability, holder, source, binding] of spec.instances) if (holder === player) lanes.push({ kind: 'instance', key: name, label: name + ' · ' + ability, sub: binding === 'printed' ? 'printed' : binding + ' ← ' + source });
  }
  // a field on several players is listed once for each, under the one label: one lane, one cell, an arrow to each
  const fields = new Map<string, { lead: string; targets: Set<string>; kind: FieldKind }>();
  for (const tick of spec.ticks) for (const field of tick.fields ?? []) {
    const known = fields.get(field[0]) ?? { lead: (kindOf(field) === 'droison' ? '' : (field[5] ?? KIND[kindOf(field)].word) + ' · ') + (field[1] === 'none' ? 'no source' : field[1]) + ' → ', targets: new Set<string>(), kind: kindOf(field) };
    known.targets.add(field[2]);
    fields.set(field[0], known);
  }
  for (const [label, { lead, targets, kind }] of fields) lanes.push({ kind: 'field', key: label, label: 'field ' + label, sub: lead + [...targets].join(', '), colour: KIND[kind].colour });
  return lanes;
};

const page = (spec: Spec, title: string): string => {
  const lanes = lanesOf(spec), rowOf = new Map(lanes.map((lane, at) => [lane.kind + ':' + lane.key, at]));
  const y = (kind: Lane['kind'], key: string) => HEAD + (rowOf.get(kind + ':' + key) ?? 0) * ROW + (ROW - CELL_H) / 2;
  const x = (at: number) => 24 + at * COL;
  const recordLines = (tick: Tick) => recordAt(spec, tick).map((entry) => ({ fresh: entry.fresh, lines: wrap(entry.text, WRAP_MONO) }));
  const eventRows = Math.max(0, ...spec.ticks.map((tick) => eventLines(tick).reduce((n, e) => n + e.lines.length, 0)));
  const recordRows = Math.max(0, ...spec.ticks.map((tick) => recordLines(tick).reduce((n, e) => n + e.lines.length, 0)));
  const eventsH = eventRows > 0 ? eventRows * LINE + 22 : 0, recordH = recordRows > 0 ? recordRows * LINE + 22 : 0;
  const eventsY = HEAD + lanes.length * ROW, recordY = eventsY + eventsH;
  const width = x(spec.ticks.length) + 20, height = recordY + recordH + 16;
  const colours = [...new Set([...Object.values(KIND).map((k) => k.colour), ...Object.values(EVENT).map((e) => e.colour), CAUSE])];
  const tip = (colour: string) => ' marker-end="url(#m' + colour.slice(1) + ')"';
  const out: string[] = [];
  out.push('<svg xmlns="http://www.w3.org/2000/svg" width="' + width + '" height="' + height + '" font-family="system-ui, sans-serif">');
  out.push('<defs>' + colours.map((colour) => '<marker id="m' + colour.slice(1) + '" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" fill="' + colour + '"/></marker>').join('') + '</defs>');
  lanes.forEach((lane, at) => { if (lane.kind === 'player') out.push('<rect x="0" y="' + (HEAD + at * ROW) + '" width="' + width + '" height="' + ROW + '" fill="#f3ead6" opacity="0.55"/>'); out.push('<line x1="0" x2="' + width + '" y1="' + (HEAD + (at + 1) * ROW) + '" y2="' + (HEAD + (at + 1) * ROW) + '" stroke="#e4dccb"/>'); });
  if (eventsH > 0) out.push('<rect x="0" y="' + eventsY + '" width="' + width + '" height="' + eventsH + '" fill="#f7f3ea"/><line x1="0" x2="' + width + '" y1="' + (eventsY + eventsH) + '" y2="' + (eventsY + eventsH) + '" stroke="#e4dccb"/>');
  spec.ticks.forEach((tick, at) => {
    const cx = x(at), prev: Tick | undefined = spec.ticks[at - 1];
    out.push('<line x1="' + (cx - 14) + '" x2="' + (cx - 14) + '" y1="8" y2="' + height + '" stroke="#cfc5b0" stroke-dasharray="2 5"/>');
    out.push('<text x="' + cx + '" y="28" font-size="18" font-weight="700" fill="#231a10">' + esc(tick.tick) + '</text>');
    if (tick.when) { const w = tick.when.length * 6.6 + 18, tx = cx + 16 + tick.tick.length * 11; out.push('<rect x="' + tx + '" y="12" width="' + w + '" height="22" rx="11" fill="#231a10"/><text x="' + (tx + 9) + '" y="27" font-size="11.5" font-weight="600" fill="#fbfaf6">' + esc(tick.when) + '</text>'); }
    out.push('<text x="' + cx + '" y="56" font-size="12.5" fill="#5b4d3a">' + esc(clip(tick.note, 56)) + '<title>' + esc(tick.note) + '</title></text>');
    out.push('<text x="' + cx + '" y="78" font-size="10.5" fill="#8a7d68">' + (at === 0 ? 'start' : 'event, then settle') + '</text>');
    const cell = (cy: number, fill: string, line: string, ink: string, head: string, sub: string, o: { dash?: string; changed?: boolean; tip?: string }) => {
      out.push('<g' + (o.changed === false ? ' opacity="0.62"' : '') + '><rect x="' + cx + '" y="' + cy + '" width="' + CELL_W + '" height="' + CELL_H + '" rx="7" fill="' + fill + '" stroke="' + line + '" stroke-width="' + (o.changed ? 2.4 : 1.4) + '"' + (o.dash ? ' stroke-dasharray="' + o.dash + '"' : '') + '/>');
      out.push('<text x="' + (cx + 9) + '" y="' + (cy + 16) + '" font-size="12.5" font-weight="700" fill="' + ink + '">' + esc(head) + '</text><text x="' + (cx + 9) + '" y="' + (cy + 32) + '" font-size="10.5" fill="' + ink + '">' + esc(clip(sub, 44)) + '</text>' + (o.tip ? '<title>' + esc(o.tip) + '</title>' : '') + '</g>');
    };
    const link = (cy: number, colour: string, dash?: string) => { if (at > 0) out.push('<line x1="' + (x(at - 1) + CELL_W) + '" x2="' + cx + '" y1="' + (cy + CELL_H / 2) + '" y2="' + (cy + CELL_H / 2) + '" stroke="' + colour + '" stroke-width="2"' + (dash ? ' stroke-dasharray="' + dash + '"' : '') + ' opacity="0.55"/>'); };
    // what lies on a player and is in force: who droisons them, and what else they carry
    const upon = (player: string, t: Tick) => {
      const on = (t.fields ?? []).filter((f) => f[2] === player && f[3] === 'active');
      const by = on.filter((f) => kindOf(f) === 'droison').map((f) => f[0]).join(', ');
      return [...((t.droisoned?.includes(player) ?? false) && by ? ['by ' + by] : []), ...on.filter((f) => kindOf(f) !== 'droison').map((f) => f[5] ?? KIND[kindOf(f)].word)].join(' · ');
    };
    for (const player of spec.players) {
      const dead = tick.dead?.includes(player) ?? false, dr = tick.droisoned?.includes(player) ?? false, sub = upon(player, tick);
      const was = prev ? [prev.dead?.includes(player) ?? false, prev.droisoned?.includes(player) ?? false, upon(player, prev)] : null, cy = y('player', player);
      link(cy, '#54432a');
      cell(cy, dr ? KIND.droison.tint : dead ? '#d9d9d9' : '#fffdf7', dr ? KIND.droison.colour : '#54432a', '#231a10', (dead ? 'dead' : 'alive') + (dr ? ' · droisoned' : ''), sub, { changed: !was || was[0] !== dead || was[1] !== dr || was[2] !== sub, tip: sub });
      (tick.fields ?? []).filter((f) => f[2] === player && f[3] === 'active' && kindOf(f) !== 'droison').forEach((f, n) => out.push('<rect x="' + (cx + CELL_W - 12 - n * 9) + '" y="' + (cy + 6) + '" width="6" height="' + (CELL_H - 12) + '" rx="3" fill="' + KIND[kindOf(f)].colour + '"/>'));
    }
    const live = (name: string, t: Tick | undefined) => (t ? (t.states[name] ?? '-') : '-') as State;
    for (const [name, , holder, source, binding] of spec.instances) {
      const state = live(name, tick), before = live(name, prev), cy = y('instance', name);
      if (state === '-') continue;
      const look = LOOK[state], reason = tick.why?.[name] ?? '', had = prev?.why?.[name] ?? '';
      if (before !== '-') link(cy, LOOK[before].line, LOOK[before].dash);
      cell(cy, look.fill, look.line, look.ink, look.word, reason, { dash: look.dash, changed: before !== state || (reason !== '' && reason !== had), tip: reason });
      // causes: the source it is bound to (when that is why it is down), and whatever the reason names
      const causes = new Set<string>();
      for (const [other] of spec.instances) if (other !== name && new RegExp('\\b' + other + '\\b').test(reason) && live(other, tick) !== '-') causes.add('instance:' + other);
      for (const [label] of tick.fields ?? []) if (new RegExp('\\b' + label + '\\b').test(reason)) causes.add('field:' + label);
      for (const player of spec.players) if (new RegExp('\\b' + player + ' is (droisoned|dead)').test(reason)) causes.add('player:' + player);
      if (causes.size === 0 && (state === 'D' || state === 'G') && source !== 'token' && binding !== 'printed' && live(source, tick) !== '-' && before !== state) causes.add('instance:' + source);
      if (causes.size === 0 && before !== state && state !== 'F' && (tick.droisoned?.includes(holder) ?? false) && state === 'D') causes.add('player:' + holder);
      [...causes].forEach((cause, n) => {
        const [kind, key] = cause.split(':') as [Lane['kind'], string], sy = y(kind, key) + CELL_H / 2, ty = cy + CELL_H / 2, ex = cx + CELL_W, bulge = 22 + n * 10 + Math.min(24, Math.abs(ty - sy) / 8);
        out.push('<path d="M' + ex + ' ' + sy + 'C' + (ex + bulge) + ' ' + sy + ' ' + (ex + bulge) + ' ' + ty + ' ' + (ex + 2) + ' ' + ty + '" fill="none" stroke="' + CAUSE + '" stroke-width="1.6"' + tip(CAUSE) + '><title>' + esc(key + ' causes ' + name + ': ' + reason) + '</title></path>');
      });
    }
    for (const field of tick.fields ?? []) {
      const [label, source, target, status] = field, look = KIND[kindOf(field)];
      const cy = y('field', label), idle = status === 'idle', had = prev?.fields?.find((f) => f[0] === label);
      const group = (tick.fields ?? []).filter((f) => f[0] === label), lead = group[0] === field;
      if (lead && had) link(cy, look.colour, had[3] === 'idle' ? '3 5' : undefined);
      if (lead) cell(cy, idle ? '#ffffff' : look.tint, look.colour, '#231a10', idle ? 'live, not in force' : 'in force', (field[5] ? field[5] + ' · ' : '') + (source === 'none' ? 'no source' : source) + ' → ' + group.map((f) => f[2]).join(', '), { dash: idle ? '3 4' : undefined, changed: !had || had[3] !== status });
      if (idle) continue;
      const bx = cx - 2, ty = y('player', target) + CELL_H / 2, fy = cy + CELL_H / 2;
      out.push('<path d="M' + bx + ' ' + fy + 'C' + (bx - 30) + ' ' + fy + ' ' + (bx - 30) + ' ' + ty + ' ' + bx + ' ' + ty + '" fill="none" stroke="' + look.colour + '" stroke-width="2"' + tip(look.colour) + '><title>' + esc(label + ' ' + look.verb + ' ' + target) + '</title></path>');
      if (lead && !loose(source) && live(source, tick) !== '-') { const sy = y('instance', source) + CELL_H / 2; out.push('<path d="M' + bx + ' ' + sy + 'C' + (bx - 16) + ' ' + sy + ' ' + (bx - 16) + ' ' + fy + ' ' + bx + ' ' + fy + '" fill="none" stroke="' + look.colour + '" stroke-width="1.4" stroke-dasharray="4 3"' + tip(look.colour) + '><title>' + esc(source + ' is the source of ' + label) + '</title></path>'); }
    }
    // what happens at this tick, where it has two ends: an arrow to the player it lands on
    (tick.events ?? []).forEach((event, n) => {
      const [kind, , from, to, outcome] = event;
      if (!to || !spec.players.includes(to)) return;
      const colour = EVENT[kind].colour, failed = kind === 'kill' && outcome !== 'died', bx = cx - 2, ty = y('player', to) + CELL_H / 2 + 11;
      const style = ' fill="none" stroke="' + colour + '" stroke-width="' + (kind === 'kill' ? 2.4 : 1.6) + '"' + (kind !== 'kill' ? ' stroke-dasharray="2 4"' : failed ? ' stroke-dasharray="7 4"' : '') + tip(colour);
      const sy = !from ? null : spec.players.includes(from) ? y('player', from) + CELL_H / 2 + 11 : live(from, tick) !== '-' || live(from, prev) !== '-' ? y('instance', from) + CELL_H / 2 + 11 : null;
      const reach = 44 + (n % 4) * 9;
      if (sy === null || sy === ty) out.push('<path d="M' + (bx - reach) + ' ' + ty + 'H' + bx + '"' + style + '><title>' + esc(said(event)) + '</title></path>');
      else out.push('<path d="M' + bx + ' ' + sy + 'C' + (bx - reach) + ' ' + sy + ' ' + (bx - reach) + ' ' + ty + ' ' + bx + ' ' + ty + '"' + style + '><title>' + esc(said(event)) + '</title></path>');
      if (failed) out.push('<text x="' + (bx - (sy === null || sy === ty ? reach / 2 : reach * 0.75)) + '" y="' + ((sy === null ? ty : (sy + ty) / 2) + 5) + '" font-size="14" font-weight="700" fill="' + colour + '" text-anchor="middle" stroke="#fbfaf6" stroke-width="3" paint-order="stroke">✕</text>');
    });
    let line = 0;
    for (const { kind, lines } of eventLines(tick)) {
      lines.forEach((text, n) => {
        const ty = eventsY + 22 + line++ * LINE, word = EVENT[kind].word;
        out.push('<text x="' + (cx + (n === 0 ? 0 : 12)) + '" y="' + ty + '" font-size="11.5" fill="#231a10">' + (n === 0 ? '<tspan font-weight="700" fill="' + EVENT[kind].colour + '">' + word + '</tspan>' + esc(text.slice(word.length)) : esc(text)) + '</text>');
      });
    }
    line = 0;
    for (const { fresh, lines } of recordLines(tick)) {
      lines.forEach((text, n) => out.push('<text x="' + (cx + (n === 0 ? 0 : 12)) + '" y="' + (recordY + 22 + line++ * LINE) + '" font-size="11" font-family="ui-monospace, monospace" fill="#231a10"' + (fresh ? ' font-weight="700"' : ' opacity="0.6"') + '>' + esc(text) + '</text>'));
    }
  });
  out.push('</svg>');
  const gutter = lanes.map((lane) => '<div class="lane ' + lane.kind + '"><b' + (lane.colour ? ' style="color:' + lane.colour + '"' : '') + '>' + esc(lane.label) + '</b><span>' + esc(lane.sub) + '</span></div>').join('') +
    (eventsH > 0 ? '<div class="lane band" style="height:' + eventsH + 'px"><b>At this tick</b><span>what happens, in order</span></div>' : '') +
    (recordH > 0 ? '<div class="lane band" style="height:' + recordH + 'px"><b>The record</b><span>so far; bold is new</span></div>' : '');
  const key = (colour: string, words: string, o: { dash?: string; width?: number } = {}) => '<span class="key"><svg width="34" height="10"><line x1="0" y1="5" x2="30" y2="5" stroke="' + colour + '" stroke-width="' + (o.width ?? 2) + '"' + (o.dash ? ' stroke-dasharray="' + o.dash + '"' : '') + '/></svg>' + words + '</span>';
  const kinds = [...new Set(spec.ticks.flatMap((tick) => (tick.fields ?? []).map(kindOf)))], arrows = [...new Set(spec.ticks.flatMap((tick) => (tick.events ?? []).filter((e) => e[3]).map((e) => e[0])))];
  const legend = (Object.keys(LOOK) as Exclude<State, '-'>[]).map((k) => '<span class="key"><i style="background:' + LOOK[k].fill + ';border:2px ' + (LOOK[k].dash ? 'dashed' : 'solid') + ' ' + LOOK[k].line + '"></i>' + LOOK[k].word + '</span>').join('') +
    kinds.map((kind) => key(KIND[kind].colour, 'field: ' + KIND[kind].verb + ' its target')).join('') + (kinds.length > 0 ? key('#6d6d6d', 'source of a field', { dash: '4 3', width: 1.4 }) : '') + key(CAUSE, 'cause of a state', { width: 1.6 }) +
    (arrows.includes('kill') ? key(EVENT.kill.colour, 'a kill that ends in a death', { width: 2.4 }) + key(EVENT.kill.colour, 'a kill that does not ✕', { dash: '7 4', width: 2.4 }) : '') +
    arrows.filter((kind) => kind !== 'kill').map((kind) => key(EVENT[kind].colour, EVENT[kind].word, { dash: '2 4', width: 1.6 })).join('');
  return '<!doctype html><html lang="en"><meta charset="utf-8"><title>' + esc(title) + '</title><style>' +
    'body{margin:0;font-family:system-ui,sans-serif;background:#fbfaf6;color:#231a10}header{padding:14px 20px 8px}h1{font-size:18px;margin:0 0 4px}p{margin:0;font-size:12.5px;color:#5b4d3a}a{color:#6a3fa0}' +
    '.wrap{display:flex;border-top:1px solid #e4dccb}.gutter{flex:0 0 ' + GUTTER + 'px;padding-top:' + HEAD + 'px;border-right:2px solid #54432a;background:#fbfaf6;z-index:1}.scroll{overflow-x:auto;flex:1}.scroll svg{display:block}' +
    '.lane{height:' + ROW + 'px;box-sizing:border-box;padding:10px 12px 0 16px;border-bottom:1px solid #e4dccb;white-space:nowrap;overflow:hidden}.lane b{display:block;font-size:13px}.lane span{font-size:11px;color:#5b4d3a}' +
    '.lane.player{background:#f3ead6}.lane.player b{font-size:15px}.lane.instance{padding-left:30px}.lane.instance b{font-family:ui-monospace,monospace}.lane.band{background:#f7f3ea}' +
    '.legend{padding:10px 20px;font-size:11.5px;color:#3a3226;display:flex;flex-wrap:wrap;gap:6px 18px;align-items:center}.key i{display:inline-block;width:13px;height:13px;border-radius:3px;margin-right:6px;vertical-align:-2px;box-sizing:border-box}' +
    '</style><header><h1>' + esc(title) + '</h1><p><a href="index.html">All timelines</a> · Time runs left to right; scroll sideways. A heavy outline marks what changed at that tick. Hover a cell or an arrow for its reason.</p></header>' +
    '<div class="wrap"><div class="gutter">' + gutter + '</div><div class="scroll">' + out.join('') + '</div></div>' +
    '<div class="legend">' + legend + '</div></html>';
};

const DIR = new URL('../propositions/', import.meta.url).pathname, OUT = DIR + 'timeline/';
const titles = new Map<string, string>();
// Propositions live in a folder per flavour of situation; a number still names one.
for await (const name of new Bun.Glob('*/[0-9]*.md').scan(DIR)) titles.set(name.split('/').pop()!.slice(0, 2), (await Bun.file(DIR + name).text()).split('\n')[0]!.replace(/^# /, ''));
const index: string[] = [];
for (const spec of [...SPECS].sort((a, b) => a.id.localeCompare(b.id))) {
  const title = (titles.get(spec.id.slice(0, 2)) ?? 'Proposition ' + spec.id) + (spec.id.length > 2 ? ' (' + spec.id.slice(3) + ')' : '');
  await Bun.write(OUT + spec.id + '.html', page(spec, title));
  index.push('<li><a href="' + spec.id + '.html">' + esc(title) + '</a> <small>' + spec.ticks.length + ' ticks</small></li>');
}
await Bun.write(OUT + 'index.html', '<!doctype html><html lang="en"><meta charset="utf-8"><title>Timelines</title><style>body{font-family:system-ui,sans-serif;background:#fbfaf6;color:#231a10;margin:30px}li{margin:6px 0}small{color:#5b4d3a}a{color:#6a3fa0}</style><h1>Causal timelines</h1><ul>' + index.join('') + '</ul></html>');
console.log('Drew ' + SPECS.length + ' timelines into ' + OUT);
