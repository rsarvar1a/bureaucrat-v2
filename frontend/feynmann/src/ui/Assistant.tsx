// The assistant's window: a conversation about the state at the cursor, with whatever steps it
// proposes shown as cards whose branch can be made the main line or thrown away.

import { useEffect, useRef, useState } from 'react';
import { MODELS, useAssistant, type Item } from '../assistant/run';
import { describe } from '../engine/mutate';
import { line } from '../engine/tree';
import { useStore } from '../store';
import { useLayout } from '../layout/store';
import { Art } from './Art';
import { Unlock } from './AssistantSettings';
import { ClearIcon, LockIcon, ModelMark, SendIcon, StopIcon } from './Icons';
import { Markdown } from './Markdown';
import { subjectOf } from './subject';

/** The steps one turn added: what each is, and whether they are the main line. */
const Proposal = ({ item }: { item: Extract<Item, { kind: 'proposal' }> }) => {
  const tree = useStore((s) => s.tree),
    pack = useStore((s) => s.pack),
    at = useStore((s) => s.at),
    goto = useStore((s) => s.goto),
    prune = useStore((s) => s.prune);
  const ids = item.ids.filter((id) => tree.nodes[id]),
    tip = ids.at(-1),
    first = ids[0];
  if (!tip || !first || ids.length < item.ids.length)
    return <div className="well proposal gone">These proposed steps were discarded.</div>;
  const onLine = line(tree).includes(tip),
    reached = tree.cursor === tip;
  return (
    <div className="well proposal" data-main={onLine || undefined}>
      <div className="proposal-head">
        <b>
          {ids.length} proposed step{ids.length === 1 ? '' : 's'}
        </b>
        <span className="muted small">
          {reached ? 'you are here' : onLine ? 'ahead on the main line' : 'a variation'}
        </span>
      </div>
      <ol>
        {ids.map((id) => {
          const node = tree.nodes[id]!,
            before = at(tree, node.parent!);
          return (
            <li key={id} onClick={() => goto(id)} title={at(tree, id).log.join('\n')}>
              <span className="named">
                <Art pack={pack} id={subjectOf(before, node.mutation)} size={18} />
                <span>{describe(before, node.mutation!, pack)}</span>
              </span>
            </li>
          );
        })}
      </ol>
      <div className="row">
        <button className="primary" data-action="accept" disabled={reached} onClick={() => goto(tip)}>
          {onLine ? 'Go to its end' : 'Make main line'}
        </button>
        <button onClick={() => prune(first)}>Discard</button>
      </div>
    </div>
  );
};

export const Assistant = () => {
  const apiKey = useAssistant((s) => s.apiKey),
    kept = useAssistant((s) => s.kept),
    items = useAssistant((s) => s.items),
    busy = useAssistant((s) => s.busy),
    model = useAssistant((s) => s.model);
  const { setKey, send, stop, clear } = useAssistant.getState();
  const settings = () => useLayout.getState().setPane('settings');
  const [text, setText] = useState(''),
    end = useRef<HTMLDivElement>(null),
    field = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    end.current?.scrollIntoView({ block: 'end' });
  }, [items, busy]);
  // The field is as tall as what is typed in it, up to a point.
  useEffect(() => {
    const el = field.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = Math.min(el.scrollHeight + 2, 220) + 'px';
  }, [text, apiKey]);
  const submit = () => {
    if (!text.trim() || busy) return;
    void send(text);
    setText('');
  };
  const name = MODELS.find((m) => m.id === model)?.label ?? model;
  if (!apiKey)
    return (
      <div className="assistant-panel">
        <div className="assistant-gate">
          {kept ? (
            <Unlock autoFocus />
          ) : (
            <button data-action="assistant-settings" onClick={settings}>
              Add a key in Settings…
            </button>
          )}
        </div>
      </div>
    );
  return (
    <div className="assistant-panel">
      <div className="chat">
        {items.map((item, n) =>
          item.kind === 'proposal' ? (
            <Proposal key={n} item={item} />
          ) : item.kind === 'assistant' ? (
            <div key={n} className="bubble assistant">
              <Markdown text={item.text} />
            </div>
          ) : (
            <div key={n} className={'bubble ' + item.kind}>
              {item.text}
            </div>
          ),
        )}
        {busy && items.at(-1)?.kind !== 'assistant' && <div className="bubble info">Thinking…</div>}
        <div ref={end} />
      </div>
      <form
        className="compose"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <textarea
          ref={field}
          rows={1}
          value={text}
          aria-label="Message"
          placeholder="Ask, or paste what happened…"
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              submit();
            }
          }}
        />
        <div className="compose-bar">
          <button
            type="button"
            className="ghost model"
            data-action="model"
            title={'Answered by ' + name + '. Change it in Settings.'}
            onClick={settings}
          >
            <ModelMark />
            <span>{name.replace(/^Claude /, '')}</span>
          </button>
          <span className="spacer" />
          {items.length > 0 && (
            <button
              type="button"
              className="ghost icon-button"
              disabled={busy}
              aria-label="Start the conversation again"
              title="Start the conversation again"
              onClick={clear}
            >
              <ClearIcon />
            </button>
          )}
          <button
            type="button"
            className="ghost icon-button"
            data-action="lock"
            disabled={busy}
            aria-label="Lock"
            title="Lock: drop the key from memory"
            onClick={() => setKey(null)}
          >
            <LockIcon />
          </button>
          {busy ? (
            <button type="button" className="icon-button send" aria-label="Stop" title="Stop" onClick={stop}>
              <StopIcon />
            </button>
          ) : (
            <button
              className="primary icon-button send"
              data-action="send"
              aria-label="Send"
              title="Send (Enter)"
              disabled={!text.trim()}
            >
              <SendIcon />
            </button>
          )}
        </div>
      </form>
    </div>
  );
};
