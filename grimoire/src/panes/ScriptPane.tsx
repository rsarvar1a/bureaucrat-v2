import { useState } from 'react';
import { Segmented } from '../components/Controls';
import { Modal } from '../components/Modal';
import { fetchScript, readScript, type Loaded } from '../game/load';
import { setScript } from '../game/reduce';
import { EDITION_NAME, groupByTeam, scriptOf } from '../game/script';
import { EDITIONS } from '../game/types';
import { apply, useGame } from '../store/games';

type Source = 'upload' | 'url' | 'paste';

/** Mode 2: which script is played. A base edition, or a script from a file, an address or a paste. */
export const ScriptPane = () => {
  const game = useGame();
  const script = scriptOf(game.script);
  const [source, setSource] = useState<Source>('upload');
  const [url, setUrl] = useState('');
  const [text, setText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const take = (loaded: Loaded, from: string) => {
    if (!loaded.ok) return setError(loaded.reason);
    setError(null);
    apply((g) => setScript(g, { kind: 'custom', raw: loaded.raw, source: from }));
  };

  const fromUrl = async () => {
    setBusy(true);
    take(await fetchScript(url), url.trim());
    setBusy(false);
  };

  const counts = groupByTeam(script.characters)
    .map((group) => `${group.characters.length} ${group.team}`)
    .join(' · ');

  return (
    <Modal
      title="Script"
      subtitle="Changing the script empties the character selection and the bluffs. Tokens already on seats stay."
    >
      <div className="current">
        <strong>{script.name ?? 'Custom script'}</strong>
        {script.author && <span className="muted"> by {script.author}</span>}
        <p className="muted">{counts || 'No characters.'}</p>
      </div>

      <h3>Editions</h3>
      <div className="row">
        {EDITIONS.map((edition) => (
          <button
            key={edition}
            className="edition"
            data-on={(game.script.kind === 'edition' && game.script.edition === edition) || undefined}
            onClick={() => {
              setError(null);
              apply((g) => setScript(g, { kind: 'edition', edition }));
            }}
          >
            {EDITION_NAME[edition]}
          </button>
        ))}
      </div>

      <h3>Custom script</h3>
      <Segmented
        label="Where the script comes from"
        value={source}
        onChange={(next) => {
          setSource(next);
          setError(null);
        }}
        options={[
          { value: 'upload', label: 'Upload a file' },
          { value: 'url', label: 'From a URL' },
          { value: 'paste', label: 'Paste JSON' },
        ]}
      />

      {source === 'upload' && (
        <input
          type="file"
          accept=".json,application/json"
          onChange={async (event) => {
            const file = event.target.files?.[0];
            if (file) take(readScript(await file.text()), file.name);
            event.target.value = '';
          }}
        />
      )}

      {source === 'url' && (
        <form
          className="row"
          onSubmit={(event) => {
            event.preventDefault();
            void fromUrl();
          }}
        >
          <input
            type="url"
            className="grow"
            placeholder="https://…/script.json"
            value={url}
            onChange={(event) => setUrl(event.target.value)}
          />
          <button className="primary" disabled={!url.trim() || busy}>
            {busy ? 'Loading…' : 'Load'}
          </button>
        </form>
      )}

      {source === 'paste' && (
        <>
          <textarea
            rows={8}
            className="mono"
            placeholder='[{"id":"_meta","name":"My script"},"washerwoman","imp", …]'
            value={text}
            onChange={(event) => setText(event.target.value)}
          />
          <div className="row">
            <button className="primary" disabled={!text.trim()} onClick={() => take(readScript(text), 'pasted')}>
              Load
            </button>
          </div>
        </>
      )}

      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
    </Modal>
  );
};
