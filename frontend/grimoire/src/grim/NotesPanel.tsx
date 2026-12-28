import { useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react';
import { addNote, editNote, removeNote } from '../game/reduce';
import { apply, useGame } from '../store/games';
import { FloatingPanel } from './FloatingPanel';

/** A note being typed: as tall as its words. Enter is done with it; Shift+Enter is a new line in it. */
const NoteText = ({
  value,
  label,
  placeholder,
  onChange,
  onEnter,
  onBlur,
  onEmptyBackspace,
  inputRef,
}: {
  value: string;
  label: string;
  placeholder?: string;
  onChange: (text: string) => void;
  onEnter: (area: HTMLTextAreaElement) => void;
  onBlur?: () => void;
  onEmptyBackspace?: () => void;
  inputRef?: (area: HTMLTextAreaElement | null) => void;
}) => {
  const own = useRef<HTMLTextAreaElement | null>(null);
  useLayoutEffect(() => {
    const area = own.current;
    if (!area) return;
    area.style.height = 'auto';
    area.style.height = `${area.scrollHeight}px`;
  }, [value]);
  const key = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      onEnter(event.currentTarget);
    }
    if (event.key === 'Backspace' && value === '' && onEmptyBackspace) {
      event.preventDefault();
      onEmptyBackspace();
    }
    if (event.key === 'Escape') event.currentTarget.blur();
  };
  return (
    <textarea
      ref={(area) => {
        own.current = area;
        inputRef?.(area);
      }}
      rows={1}
      value={value}
      placeholder={placeholder}
      aria-label={label}
      onChange={(event) => onChange(event.target.value)}
      onKeyDown={key}
      onBlur={onBlur}
    />
  );
};

/**
 * The Storyteller's notes on the game, one beneath another, below the bluffs. Each is typed
 * straight into; the open one at the foot becomes a note on Enter. Gone while the grimoire is
 * hidden, since a note is as secret as a token.
 */
export const NotesPanel = () => {
  const game = useGame();
  const [draft, setDraft] = useState('');
  const draftArea = useRef<HTMLTextAreaElement | null>(null);
  if (!game.grimShown) return null;

  const commit = () => {
    const text = draft.trim();
    if (text) apply((g) => addNote(g, text));
    setDraft('');
  };

  return (
    <FloatingPanel id="notes" side="left" dock="bottom" title="Notes" label="Notes">
      <ul className="notes">
        {game.notes.map((note, index) => (
          <li key={note.id}>
            <NoteText
              value={note.text}
              label={`Note ${index + 1}`}
              // Typing is not a move to take back one letter at a time; adding and removing are.
              onChange={(text) => apply((g) => editNote(g, note.id, text), false)}
              onEnter={() => draftArea.current?.focus()}
              onBlur={() => note.text.trim() === '' && apply((g) => removeNote(g, note.id))}
              onEmptyBackspace={() => {
                apply((g) => removeNote(g, note.id));
                draftArea.current?.focus();
              }}
            />
            <button
              className="ghost"
              aria-label={`Remove note ${index + 1}`}
              title="Remove"
              onClick={() => apply((g) => removeNote(g, note.id))}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          </li>
        ))}
        <li data-draft>
          <NoteText
            value={draft}
            label="New note"
            placeholder="Note"
            onChange={setDraft}
            onEnter={commit}
            onBlur={commit}
            inputRef={(area) => (draftArea.current = area)}
          />
        </li>
      </ul>
    </FloatingPanel>
  );
};
