// Choosing one record of a library where it is used (the script of a game, the theme worn, the
// rulepack played): a field to type in that suggests what is kept, the best match first. Keeping
// house among the records is the library's own pane; this only picks.

import { useEffect, useMemo, useRef, useState } from 'react';
import { suggest, type Suggestion } from './suggest';

export const LibraryPick = ({
  items,
  value,
  onPick,
  label,
  placeholder = 'Type to find…',
  none = 'Nothing kept is called that',
}: {
  items: readonly Suggestion[];
  /** The id of the one that is on, if one of these is. */
  value: string | null;
  onPick: (id: string) => void;
  label: string;
  placeholder?: string;
  none?: string;
}) => {
  const [open, setOpen] = useState(false),
    [query, setQuery] = useState(''),
    [at, setAt] = useState(0);
  const list = useRef<HTMLUListElement>(null);
  const current = items.find((item) => item.id === value),
    found = useMemo(() => suggest(items, query), [items, query]);
  useEffect(() => setAt(0), [query, open]);
  useEffect(() => {
    list.current?.querySelector('[data-at]')?.scrollIntoView({ block: 'nearest' });
  }, [at]);
  const pick = (id: string) => {
    onPick(id);
    setOpen(false);
    setQuery('');
  };
  return (
    <div className="library-pick" data-open={open || undefined}>
      <input
        type="text"
        role="combobox"
        aria-label={label}
        aria-expanded={open}
        aria-autocomplete="list"
        autoComplete="off"
        spellCheck={false}
        value={open ? query : (current?.name ?? '')}
        placeholder={open ? (current?.name ?? placeholder) : placeholder}
        onFocus={() => setOpen(true)}
        onBlur={() => {
          setOpen(false);
          setQuery('');
        }}
        onChange={(event) => {
          setOpen(true);
          setQuery(event.target.value);
        }}
        onKeyDown={(event) => {
          if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault();
            setOpen(true);
            if (found.length) setAt((at + (event.key === 'ArrowDown' ? 1 : found.length - 1)) % found.length);
          } else if (event.key === 'Enter' && open && found[at]) {
            event.preventDefault();
            event.stopPropagation();
            pick(found[at].id);
            event.currentTarget.blur();
          } else if (event.key === 'Escape' && open) {
            // The first Escape shuts the list, not the pane it is in.
            event.preventDefault();
            event.stopPropagation();
            event.nativeEvent.stopImmediatePropagation();
            event.currentTarget.blur();
          }
        }}
      />
      {open && (
        <ul ref={list} className="library-pick-list" role="listbox" aria-label={label}>
          {found.map((item, n) => (
            <li
              key={item.id}
              role="option"
              aria-selected={item.id === value}
              data-at={n === at || undefined}
              data-on={item.id === value || undefined}
              // Before the field loses the keyboard, so the press is not lost with it.
              onMouseDown={(event) => {
                event.preventDefault();
                pick(item.id);
                (document.activeElement as HTMLElement | null)?.blur();
              }}
              onMouseEnter={() => setAt(n)}
            >
              {query === '' && item.group && found[n - 1]?.group !== item.group && (
                <span className="library-pick-group">{item.group}</span>
              )}
              <span className="library-pick-name">{item.name}</span>
              {item.detail && <span className="muted small">{item.detail}</span>}
            </li>
          ))}
          {found.length === 0 && <li className="muted small library-pick-none">{none}</li>}
        </ul>
      )}
    </div>
  );
};
