// Filling in what led to a later state: steps go in before what follows the cursor, and the next
// checkpoint down the line says what it still cannot account for.

import { line } from '../engine/tree';
import { useStore } from '../store';

export const Backfill = () => {
  const tree = useStore((s) => s.tree),
    at = useStore((s) => s.at),
    goto = useStore((s) => s.goto),
    inserting = useStore((s) => s.inserting),
    setInserting = useStore((s) => s.setInserting);
  const ids = line(tree),
    from = ids.indexOf(tree.cursor),
    follows = tree.nodes[tree.cursor]!.main !== null;
  const next = ids.slice(from).find((id) => tree.nodes[id]!.mutation?.type === 'checkpoint');
  if (!follows && !next) return null;
  const node = next ? tree.nodes[next]! : null,
    residual = next ? at(tree, next).residual : [];
  return (
    <div className={'well backfill' + (inserting && follows ? ' on' : '')}>
      {follows && (
        <label className="named">
          <input
            type="checkbox"
            data-action="insert"
            checked={inserting}
            onChange={(e) => setInserting(e.target.checked)}
          />
          <span>
            <b>Insert steps here</b>
          </span>
        </label>
      )}
      {node?.mutation?.type === 'checkpoint' && (
        <div className="owing">
          <a onClick={() => goto(node.id)}>Checkpoint: {node.mutation.label}</a>
          {residual.length === 0 ? (
            <p className="small accounted">Everything in it is accounted for.</p>
          ) : (
            <>
              <p className="small muted">{residual.length} unexplained:</p>
              <ul className="log small">
                {residual.map((item, n) => (
                  <li key={n}>{item}</li>
                ))}
              </ul>
            </>
          )}
        </div>
      )}
    </div>
  );
};
