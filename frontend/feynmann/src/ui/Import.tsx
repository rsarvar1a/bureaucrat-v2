// Bringing a table in from the grimoire as a checkpoint at the cursor.

import { useEffect, useRef, useState } from 'react';
import { readState, unpack, type Sighting } from '../import/grimoire';
import { characterOf } from '../pack/types';
import { useStore } from '../store';
import { Art } from './Art';
import { Check, Field } from './Controls';
import { Modal } from './Modal';

export const Import = ({ close }: { close: () => void }) => {
  const pack = useStore((s) => s.pack),
    tree = useStore((s) => s.tree),
    at = useStore((s) => s.at),
    play = useStore((s) => s.play),
    setScript = useStore((s) => s.setScript);
  const [text, setText] = useState(''),
    [sighting, setSighting] = useState<Sighting | null>(null),
    [label, setLabel] = useState(''),
    [withScript, setWithScript] = useState(true);
  const fileInput = useRef<HTMLInputElement>(null),
    world = at(tree, tree.cursor),
    fresh = world.players.length === 0;
  useEffect(() => {
    let stale = false;
    if (!text.trim()) {
      setSighting(null);
      return;
    }
    void unpack(text).then((raw) => {
      if (stale) return;
      const read = readState(raw, pack);
      setSighting(read);
      if (read.ok) setLabel(read.label);
    });
    return () => {
      stale = true;
    };
  }, [text, pack]);
  const add = () => {
    if (sighting?.ok) {
      if (sighting.script && withScript) setScript(sighting.script);
      play({ type: 'checkpoint', label: label.trim() || 'grimoire', seats: sighting.seats });
      close();
    }
  };
  return (
    <Modal
      title="Import from the grimoire"
      label="Import from the grimoire"
      kind="import"
      close={close}
      footer={
        <>
          <span className="spacer" />
          <button onClick={close}>Cancel</button>
          <button className="primary" data-action="import" disabled={!sighting?.ok} onClick={add}>
            {fresh ? 'Set the table' : 'Add as a checkpoint'}
          </button>
        </>
      }
    >
      <textarea value={text} placeholder="grim1.…" rows={4} onChange={(e) => setText(e.target.value)} autoFocus />
      <div className="row">
        <button onClick={() => fileInput.current?.click()}>Open a file…</button>
        <input
          ref={fileInput}
          type="file"
          accept=".json,.txt,application/json,text/plain"
          hidden
          onChange={(e) => {
            void e.target.files?.[0]?.text().then(setText);
            e.target.value = '';
          }}
        />
      </div>
      {sighting && !sighting.ok && <p className="error">{sighting.reason}</p>}
      {sighting?.ok && (
        <>
          {sighting.unknown.length > 0 && (
            <p className="error">
              This rulepack has no {sighting.unknown.join(', ')}:{' '}
              {sighting.unknown.length === 1 ? 'that seat comes' : 'those seats come'} in with no character.
            </p>
          )}
          <div className="well seats">
            {sighting.seats.map((seat, n) => (
              <div key={n} className="named seat">
                <Art pack={pack} id={seat.character} size={24} />
                <b>{seat.name}</b>
                <span className="muted">
                  {characterOf(pack, seat.character)?.name ?? 'no character'}
                  {seat.alignment ? ' · ' + seat.alignment : ''}
                  {seat.alive ? '' : ' · dead'}
                  {seat.droisoned ? ' · drunk or poisoned' : ''}
                </span>
              </div>
            ))}
          </div>
          {sighting.script && (
            <Check checked={withScript} onChange={setWithScript}>
              Use its script, <b>{sighting.scriptName}</b>
            </Check>
          )}
          <Field label="Called">
            <input value={label} onChange={(e) => setLabel(e.target.value)} />
          </Field>
        </>
      )}
    </Modal>
  );
};
