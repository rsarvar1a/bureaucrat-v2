// The assistant's part of Settings: which model answers, and the user's own key. The key goes from
// this page to the API and nowhere else; kept, it is kept encrypted under a passphrase (`vault.ts`).

import { useState } from 'react';
import { MODELS, useAssistant } from '../assistant/run';
import { forget, seal, unseal } from '../assistant/vault';
import { Check, Field } from './Controls';
import { ModelMark } from './Icons';

/** The passphrase of a key kept here: all the assistant's own panel asks for. */
export const Unlock = ({ autoFocus = false }: { autoFocus?: boolean }) => {
  const setKey = useAssistant((s) => s.setKey);
  const [pass, setPass] = useState(''),
    [problem, setProblem] = useState(''),
    [working, setWorking] = useState(false);
  const unlock = async () => {
    setWorking(true);
    const found = await unseal(localStorage, pass);
    setWorking(false);
    if (found) setKey(found);
    else setProblem('That passphrase does not open the key kept here.');
  };
  return (
    <form
      className="unlock"
      onSubmit={(e) => {
        e.preventDefault();
        void unlock();
      }}
    >
      <input
        type="password"
        autoComplete="off"
        placeholder="Passphrase"
        aria-label="Passphrase"
        value={pass}
        autoFocus={autoFocus}
        onChange={(e) => {
          setPass(e.target.value);
          setProblem('');
        }}
      />
      <button className="primary" data-action="unlock" disabled={working || !pass}>
        {working ? 'Opening…' : 'Unlock'}
      </button>
      {problem && <span className="error small">{problem}</span>}
    </form>
  );
};

const NewKey = () => {
  const { setKey, setKept } = useAssistant.getState();
  const [key, setKeyText] = useState(''),
    [pass, setPass] = useState(''),
    [remember, setRemember] = useState(false),
    [problem, setProblem] = useState(''),
    [working, setWorking] = useState(false);
  const use = async () => {
    const trimmed = key.trim();
    if (!trimmed) return setProblem('Paste a key.');
    if (remember && pass.length < 8) return setProblem('Choose a passphrase of at least 8 characters.');
    if (remember) {
      setWorking(true);
      await seal(localStorage, trimmed, pass);
      setWorking(false);
      setKept(true);
    }
    setKey(trimmed);
  };
  return (
    <form
      className="newkey"
      onSubmit={(e) => {
        e.preventDefault();
        void use();
      }}
    >
      <input
        type="password"
        autoComplete="off"
        spellCheck={false}
        placeholder="sk-ant-…"
        aria-label="Anthropic API key"
        value={key}
        data-role="key"
        onChange={(e) => {
          setKeyText(e.target.value);
          setProblem('');
        }}
      />
      <Check
        checked={remember}
        onChange={setRemember}
        title="Kept in this browser, encrypted under a passphrase asked for each session"
      >
        Remember on this device
      </Check>
      {remember && (
        <input
          type="password"
          autoComplete="off"
          placeholder="Passphrase to encrypt it with"
          aria-label="Passphrase to encrypt it with"
          value={pass}
          onChange={(e) => {
            setPass(e.target.value);
            setProblem('');
          }}
        />
      )}
      <button className="primary" data-action="use-key" disabled={working}>
        {working ? 'Encrypting…' : 'Use this key'}
      </button>
      {problem && <span className="error small">{problem}</span>}
    </form>
  );
};

export const AssistantSettings = () => {
  const apiKey = useAssistant((s) => s.apiKey),
    kept = useAssistant((s) => s.kept),
    busy = useAssistant((s) => s.busy),
    model = useAssistant((s) => s.model);
  const { setKey, setKept, setModel } = useAssistant.getState();
  const forgetIt = () => {
    forget(localStorage);
    setKept(false);
    setKey(null);
  };
  return (
    <>
      <h3>Assistant</h3>
      <Field label="Model">
        <div className="models" role="radiogroup" aria-label="Model">
          {MODELS.map((m) => (
            <button
              key={m.id}
              role="radio"
              aria-checked={m.id === model}
              data-on={m.id === model || undefined}
              data-model={m.id}
              onClick={() => setModel(m.id)}
            >
              <ModelMark />
              {m.label}
            </button>
          ))}
        </div>
      </Field>
      <Field label="API key">
        {apiKey ? (
          <div className="row">
            <span className="chip functional">{kept ? 'Unlocked' : 'In use until this tab is closed'}</span>
            <button data-action="lock" disabled={busy} title="Drop the key from memory" onClick={() => setKey(null)}>
              Lock
            </button>
            {kept && (
              <button disabled={busy} title="Delete the key kept on this device" onClick={forgetIt}>
                Forget
              </button>
            )}
          </div>
        ) : kept ? (
          <div className="row">
            <Unlock />
            <button title="Delete the key kept on this device" onClick={forgetIt}>
              Forget
            </button>
          </div>
        ) : (
          <NewKey />
        )}
      </Field>
    </>
  );
};
