// A select that can show a picture beside each name, which a native one cannot.

import { useEffect, useRef, useState } from 'react';
import type { Rulepack } from '../pack/types';
import { Art } from './Art';

export type Item = { id: string; label: string; sub?: string; art?: string | null; group?: string };
type Props = { pack: Rulepack; items: Item[]; value: string; onChange: (id: string) => void; placeholder?: string };

export const Picker = ({ pack, items, value, onChange, placeholder = 'choose…' }: Props) => {
  const [open, setOpen] = useState(false),
    [query, setQuery] = useState('');
  const box = useRef<HTMLDivElement>(null),
    current = items.find((item) => item.id === value);
  useEffect(() => {
    if (!open) return;
    const away = (event: PointerEvent) => {
      if (!box.current?.contains(event.target as Node)) setOpen(false);
    };
    const key = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    window.addEventListener('pointerdown', away);
    window.addEventListener('keydown', key);
    return () => {
      window.removeEventListener('pointerdown', away);
      window.removeEventListener('keydown', key);
    };
  }, [open]);
  const shown = items.filter((item) => item.label.toLowerCase().includes(query.trim().toLowerCase()));
  const groups = [...new Set(shown.map((item) => item.group ?? ''))];
  const choose = (id: string) => {
    onChange(id);
    setOpen(false);
  };
  return (
    <div className="picker" ref={box}>
      <button
        type="button"
        className="picker-button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => {
          setOpen(!open);
          setQuery('');
        }}
      >
        {current ? (
          <>
            <Art pack={pack} id={current.art} size={22} />
            <span className="picker-label">{current.label}</span>
          </>
        ) : (
          <span className="picker-label muted">{placeholder}</span>
        )}
        <span className="caret">▾</span>
      </button>
      {open && (
        <div className="picker-list" role="listbox">
          {items.length > 8 && (
            <input
              autoFocus
              value={query}
              placeholder="Search…"
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && shown[0]) choose(shown[0].id);
              }}
            />
          )}
          {groups.map((group) => (
            <div key={group}>
              {group && <div className="picker-group">{group}</div>}
              {shown
                .filter((item) => (item.group ?? '') === group)
                .map((item) => (
                  <div
                    key={item.id}
                    role="option"
                    aria-selected={item.id === value}
                    data-id={item.id}
                    className={'picker-item' + (item.id === value ? ' on' : '')}
                    onClick={() => choose(item.id)}
                  >
                    <Art pack={pack} id={item.art} size={24} />
                    <span>
                      {item.label}
                      {item.sub && <small> {item.sub}</small>}
                    </span>
                  </div>
                ))}
            </div>
          ))}
          {shown.length === 0 && <div className="picker-group">Nothing matches.</div>}
        </div>
      )}
    </div>
  );
};
