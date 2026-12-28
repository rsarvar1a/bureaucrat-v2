// The game tree as a directory of decisions. States that follow one another with nothing to choose
// run straight down, each with its step number; where one has several ways on, each way is a folder
// beneath it, and a way that forks again holds folders of its own. A state can carry a few words of
// the user's, which is how a variation is named.

import { useState, type ReactNode } from 'react';
import { describe } from '../engine/mutate';
import { decisions, outline, stepOf, type Run } from '../engine/tree';
import { useStore } from '../store';
import { Art } from './Art';
import { PencilIcon } from './Icons';
import { subjectOf } from './subject';

export const Variations = () => {
  const tree = useStore((s) => s.tree),
    pack = useStore((s) => s.pack),
    at = useStore((s) => s.at),
    goto = useStore((s) => s.goto),
    prune = useStore((s) => s.prune),
    tag = useStore((s) => s.tag);
  const [shut, setShut] = useState<ReadonlySet<string>>(new Set()),
    [editing, setEditing] = useState<string | null>(null);
  const onLine = new Set<string>();
  for (let id: string | null = tree.cursor; id; id = tree.nodes[id]!.parent) onLine.add(id);
  const what = (id: string) => {
    const node = tree.nodes[id]!;
    return node.parent && node.mutation ? describe(at(tree, node.parent), node.mutation, pack) : 'start';
  };
  const toggle = (id: string) => {
    const next = new Set(shut);
    if (!next.delete(id)) next.add(id);
    setShut(next);
  };

  /** One state. `way` is set on the first state of a folder, which is also what opens and shuts it. */
  const row = (id: string, step: number, way: { size: number; letter: string } | null, forks: number): ReactNode => {
    const node = tree.nodes[id]!,
      before = node.parent ? at(tree, node.parent) : null;
    return (
      <div
        key={id}
        className="vrow"
        data-node={id}
        data-cursor={id === tree.cursor || undefined}
        data-online={onLine.has(id) || undefined}
        data-fork={forks > 1 || undefined}
        onClick={() => goto(id)}
      >
        {way && way.size > 1 ? (
          <button
            className="ghost vcaret"
            aria-expanded={!shut.has(id)}
            title={shut.has(id) ? 'Open this variation' : 'Shut this variation'}
            onClick={(e) => {
              e.stopPropagation();
              toggle(id);
            }}
          >
            {shut.has(id) ? '▸' : '▾'}
          </button>
        ) : (
          <span className="vcaret" />
        )}
        <span className="vstep" title={'Step ' + step}>
          {step}
          {way?.letter}
        </span>
        {before && <Art pack={pack} id={subjectOf(before, node.mutation)} size={18} />}
        {editing === id ? (
          <input
            className="vtag-edit"
            autoFocus
            defaultValue={node.tag ?? ''}
            placeholder="A few words for this variation"
            maxLength={80}
            onClick={(e) => e.stopPropagation()}
            onBlur={(e) => {
              tag(id, e.target.value);
              setEditing(null);
            }}
            onKeyDown={(e) => {
              e.stopPropagation();
              if (e.key === 'Enter') e.currentTarget.blur();
              if (e.key === 'Escape') setEditing(null);
            }}
          />
        ) : (
          <>
            {node.tag && (
              <span className="vtag" title="Rename" onDoubleClick={() => setEditing(id)}>
                {node.tag}
              </span>
            )}
            <span className="vwhat">{what(id)}</span>
          </>
        )}
        {forks > 1 && <span className="vcount">{forks} ways</span>}
        {way && shut.has(id) && way.size > 1 && <span className="vcount">+{way.size - 1}</span>}
        {node.parent && editing !== id && (
          <span className="vtools">
            <button
              className="ghost"
              data-action="tag"
              title={node.tag ? 'Change the note on this state' : 'Put a note on this state'}
              onClick={(e) => {
                e.stopPropagation();
                setEditing(id);
              }}
            >
              <PencilIcon />
            </button>
            <button
              className="ghost"
              title="Delete this state and everything after it"
              onClick={(e) => {
                e.stopPropagation();
                if (node.children.length === 0 || confirm('Delete this state and the states after it?')) prune(id);
              }}
            >
              ×
            </button>
          </span>
        )}
      </div>
    );
  };

  const draw = (run: Run, first: number, way: { size: number; letter: string } | null): ReactNode => {
    const head = run.steps[0]!,
      open = !way || !shut.has(head),
      last = run.steps.length - 1;
    return (
      <>
        {run.steps.map((id, n) =>
          n === 0 || open ? row(id, first + n, n === 0 ? way : null, n === last ? run.ways.length : 0) : null,
        )}
        {open &&
          run.ways.map((w, n) => (
            <div key={w.id} className="vfolder" data-online={onLine.has(w.id) || undefined}>
              {draw(w.run, first + run.steps.length, { size: w.size, letter: String.fromCharCode(97 + (n % 26)) })}
            </div>
          ))}
      </>
    );
  };

  const taken = decisions(tree);
  return (
    <div className="variations">
      <nav className="vpath" aria-label="The decisions that lead here">
        <a onClick={() => goto(tree.root)}>start</a>
        {taken.map((id) => (
          <span key={id}>
            <span className="muted"> / </span>
            <a onClick={() => goto(id)} title={what(id)}>
              {stepOf(tree, id)} {tree.nodes[id]!.tag ?? what(id)}
            </a>
          </span>
        ))}
      </nav>
      <div className="vlist">{draw(outline(tree), 0, null)}</div>
    </div>
  );
};
