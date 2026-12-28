// The pictures on the toolbar and the panels: line drawings in the grimoire's hand.

const Icon = ({ d, children }: { d?: string; children?: React.ReactNode }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    {d && <path d={d} />}
    {children}
  </svg>
);

export const UndoIcon = () => <Icon d="M9 14L4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3" />;
export const RedoIcon = () => <Icon d="M15 14l5-5-5-5M20 9H10a6 6 0 0 0 0 12h3" />;
export const GearIcon = () => (
  <Icon d="M12 2.8l1.6 2.3 2.7-.6.9 2.6 2.6.9-.6 2.7 2.3 1.6-2.3 1.6.6 2.7-2.6.9-.9 2.6-2.7-.6-1.6 2.3-1.6-2.3-2.7.6-.9-2.6-2.6-.9.6-2.7L2.5 12.3l2.3-1.6-.6-2.7 2.6-.9.9-2.6 2.7.6z">
    <circle cx="12" cy="12.3" r="3" />
  </Icon>
);
export const PinIcon = ({ off }: { off: boolean }) => (
  <Icon d="M9 3h6l-1 6 3.5 3.5v1.5h-11v-1.5L10 9 9 3zM12 14v7">{off && <path d="M4 4l16 16" />}</Icon>
);
export const PencilIcon = () => <Icon d="M4 20l1-4L16.5 4.5a2.1 2.1 0 0 1 3 3L8 19l-4 1zM14.5 6.5l3 3" />;
export const SendIcon = () => <Icon d="M12 19V5M6 11l6-6 6 6" />;
export const StopIcon = () => (
  <Icon>
    <rect x="7" y="7" width="10" height="10" rx="1.5" />
  </Icon>
);
export const LockIcon = () => (
  <Icon d="M8 11V8a4 4 0 0 1 8 0v3">
    <rect x="5" y="11" width="14" height="9" rx="2" />
  </Icon>
);
export const ClearIcon = () => (
  <Icon d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3" />
);

/** The mark the assistant's models go by: a burst of rays, in their maker's colour. Drawn here, so nothing is fetched to show it. */
export const ModelMark = ({ size = 16 }: { size?: number }) => (
  <svg className="model-mark" viewBox="0 0 24 24" width={size} height={size} aria-hidden="true">
    {[0, 30, 60, 90, 120, 150].map((turn) => (
      <path key={turn} d="M12 2.2v19.6" transform={'rotate(' + turn + ' 12 12)'} />
    ))}
  </svg>
);
