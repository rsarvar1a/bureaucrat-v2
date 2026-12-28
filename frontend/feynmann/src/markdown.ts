// Markdown as the assistant writes it, read into a small tree for `ui/Markdown.tsx` to draw. Pure. It is
// read, never run: nothing here makes HTML, and a link is kept only if it goes somewhere ordinary.

export type Inline =
  | string
  | { t: 'code'; text: string }
  | { t: 'b' | 'i' | 's'; kids: Inline[] }
  | { t: 'a'; href: string; kids: Inline[] };

export type Block =
  | { t: 'p'; kids: Inline[] }
  | { t: 'h'; level: number; kids: Inline[] }
  | { t: 'code'; lang: string; text: string }
  | { t: 'hr' }
  | { t: 'quote'; blocks: Block[] }
  | { t: 'list'; ordered: boolean; start: number; items: Block[][] }
  | { t: 'table'; head: Inline[][]; rows: Inline[][][] };

const SAFE = /^(https?:\/\/|mailto:)/i;
// An escaped mark; code; a link; strong; emphasis; struck through.
const MARK =
  /\\([\\`*_{}[\]()#+\-.!~|>])|(`+)([\s\S]*?[^`])\2(?!`)|\[([^\]\n]+)\]\(([^)\s]+)\)|(\*\*|__)(?=\S)([\s\S]*?\S)\6(?!\*)|(\*|_)(?=\S)([\s\S]*?\S)\8|~~(?=\S)([\s\S]*?\S)~~/g;
const WORD = /[A-Za-z0-9]/;

export const inline = (text: string): Inline[] => {
  const out: Inline[] = [];
  const say = (piece: string) => {
    if (!piece) return;
    if (typeof out.at(-1) === 'string') out[out.length - 1] = (out.at(-1) as string) + piece;
    else out.push(piece);
  };
  const mark = new RegExp(MARK.source, 'g');
  let at = 0;
  for (let found = mark.exec(text); found; found = mark.exec(text)) {
    const [whole, escaped, , code, label, href, , strong, soft, emphasis, struck] = found;
    // An underscore inside a word is part of the word: snake_case is not emphasis.
    const inWord =
      (soft === '_' || found[6] === '__') &&
      (WORD.test(text[found.index - 1] ?? '') || WORD.test(text[found.index + whole.length] ?? ''));
    if (inWord) {
      say(text.slice(at, found.index + 1));
      at = mark.lastIndex = found.index + 1;
      continue;
    }
    say(text.slice(at, found.index));
    at = found.index + whole.length;
    if (escaped !== undefined) say(escaped);
    else if (code !== undefined) out.push({ t: 'code', text: code.trim() || code });
    else if (label !== undefined && href !== undefined) {
      if (SAFE.test(href)) out.push({ t: 'a', href, kids: inline(label) });
      else say(label);
    } else if (strong !== undefined) out.push({ t: 'b', kids: inline(strong) });
    else if (emphasis !== undefined) out.push({ t: 'i', kids: inline(emphasis) });
    else if (struck !== undefined) out.push({ t: 's', kids: inline(struck) });
  }
  say(text.slice(at));
  return out;
};

const FENCE = /^\s*(```+|~~~+)\s*([\w+-]*)\s*$/;
const HEADING = /^\s{0,3}(#{1,6})\s+(.*?)\s*#*\s*$/;
const RULE = /^\s{0,3}([-*_])(\s*\1){2,}\s*$/;
const ITEM = /^(\s*)([-*+]|\d{1,9}[.)])(\s+|$)/;
const DIVIDER = /^\s*\|?\s*:?-{1,}:?\s*(\|\s*:?-{1,}:?\s*)*\|?\s*$/;
const cells = (line: string): string[] =>
  line
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split(/(?<!\\)\|/)
    .map((cell) => cell.trim().replace(/\\\|/g, '|'));
const indentOf = (line: string) => line.length - line.trimStart().length;

export const blocks = (source: string): Block[] => {
  const lines = source.replace(/\r\n?/g, '\n').replace(/\t/g, '    ').split('\n');
  const out: Block[] = [];
  let n = 0;
  const starts = (line: string) =>
    FENCE.test(line) || HEADING.test(line) || RULE.test(line) || /^\s*>/.test(line) || ITEM.test(line);
  while (n < lines.length) {
    const line = lines[n]!;
    if (!line.trim()) {
      n++;
      continue;
    }
    const fence = FENCE.exec(line);
    if (fence) {
      const body: string[] = [];
      n++;
      // A fence still being written runs to the end: the reply is drawn as it arrives.
      while (
        n < lines.length &&
        !(lines[n]!.trim().startsWith(fence[1]!) && FENCE.test(lines[n]!) && !FENCE.exec(lines[n]!)![2])
      )
        body.push(lines[n++]!);
      n++;
      out.push({ t: 'code', lang: fence[2] ?? '', text: body.join('\n') });
      continue;
    }
    const heading = HEADING.exec(line);
    if (heading) {
      out.push({ t: 'h', level: heading[1]!.length, kids: inline(heading[2]!) });
      n++;
      continue;
    }
    if (RULE.test(line)) {
      out.push({ t: 'hr' });
      n++;
      continue;
    }
    if (/^\s*>/.test(line)) {
      const quoted: string[] = [];
      while (n < lines.length && /^\s*>/.test(lines[n]!)) quoted.push(lines[n++]!.replace(/^\s*>\s?/, ''));
      out.push({ t: 'quote', blocks: blocks(quoted.join('\n')) });
      continue;
    }
    const first = ITEM.exec(line);
    if (first) {
      const base = first[1]!.length,
        ordered = /\d/.test(first[2]!),
        items: string[][] = [];
      while (n < lines.length) {
        const here = lines[n]!,
          item = ITEM.exec(here);
        if (item && item[1]!.length <= base + 1) {
          if (/\d/.test(item[2]!) !== ordered) break;
          // What follows the mark is the item's first line; the rest of it is set under that.
          items.push([here.slice(item[0].length)]);
        } else if (!here.trim()) {
          // A blank line stays in the list only if the list goes on after it.
          const next = lines.slice(n + 1).find((l) => l.trim());
          if (
            next === undefined ||
            (indentOf(next) <= base && !(ITEM.test(next) && /\d/.test(ITEM.exec(next)![2]!) === ordered))
          )
            break;
          items.at(-1)!.push('');
        } else if (indentOf(here) > base) items.at(-1)!.push(here);
        else if (starts(here)) break;
        else items.at(-1)!.push(here);
        n++;
      }
      out.push({
        t: 'list',
        ordered,
        start: ordered ? parseInt(first[2]!, 10) : 1,
        items: items.map(([head, ...rest]) => {
          const least = Math.min(...rest.filter((l) => l.trim()).map(indentOf), Infinity);
          return blocks([head, ...rest.map((l) => l.slice(Number.isFinite(least) ? least : 0))].join('\n'));
        }),
      });
      continue;
    }
    if (line.includes('|') && n + 1 < lines.length && DIVIDER.test(lines[n + 1]!) && lines[n + 1]!.includes('-')) {
      const head = cells(line).map(inline),
        rows: Inline[][][] = [];
      n += 2;
      while (n < lines.length && lines[n]!.trim() && lines[n]!.includes('|')) rows.push(cells(lines[n++]!).map(inline));
      out.push({ t: 'table', head, rows });
      continue;
    }
    const para: string[] = [];
    while (n < lines.length && lines[n]!.trim() && !(para.length > 0 && starts(lines[n]!)))
      para.push(lines[n++]!.trim());
    out.push({ t: 'p', kids: inline(para.join('\n')) });
  }
  return out;
};
