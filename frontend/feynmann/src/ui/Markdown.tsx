// Markdown drawn as elements: see `src/markdown.ts` for what is read.

import { Fragment, useMemo, type ReactNode } from 'react';
import { blocks, type Block, type Inline } from '../markdown';

const spans = (kids: Inline[]): ReactNode =>
  kids.map((kid, n) =>
    typeof kid === 'string' ? (
      <Fragment key={n}>{kid}</Fragment>
    ) : kid.t === 'code' ? (
      <code key={n}>{kid.text}</code>
    ) : kid.t === 'a' ? (
      <a key={n} href={kid.href} target="_blank" rel="noopener noreferrer">
        {spans(kid.kids)}
      </a>
    ) : kid.t === 'b' ? (
      <strong key={n}>{spans(kid.kids)}</strong>
    ) : kid.t === 'i' ? (
      <em key={n}>{spans(kid.kids)}</em>
    ) : (
      <s key={n}>{spans(kid.kids)}</s>
    ),
  );

const draw = (list: Block[], tight = false): ReactNode =>
  list.map((block, n) => {
    if (block.t === 'p')
      return tight && n === 0 ? <Fragment key={n}>{spans(block.kids)}</Fragment> : <p key={n}>{spans(block.kids)}</p>;
    if (block.t === 'h') {
      const Tag = ('h' + Math.min(6, block.level + 2)) as 'h3' | 'h4' | 'h5' | 'h6';
      return <Tag key={n}>{spans(block.kids)}</Tag>;
    }
    if (block.t === 'code')
      return (
        <pre key={n}>
          <code>{block.text}</code>
        </pre>
      );
    if (block.t === 'hr') return <hr key={n} />;
    if (block.t === 'quote') return <blockquote key={n}>{draw(block.blocks)}</blockquote>;
    if (block.t === 'list') {
      const items = block.items.map((item, k) => <li key={k}>{draw(item, true)}</li>);
      return block.ordered ? (
        <ol key={n} start={block.start}>
          {items}
        </ol>
      ) : (
        <ul key={n}>{items}</ul>
      );
    }
    return (
      <div key={n} className="md-table">
        <table>
          <thead>
            <tr>
              {block.head.map((cell, k) => (
                <th key={k}>{spans(cell)}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {block.rows.map((row, r) => (
              <tr key={r}>
                {row.map((cell, k) => (
                  <td key={k}>{spans(cell)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  });

export const Markdown = ({ text }: { text: string }) => {
  const read = useMemo(() => blocks(text), [text]);
  return <div className="md">{draw(read)}</div>;
};
