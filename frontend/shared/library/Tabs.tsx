// The kinds of thing a site keeps, as tabs across the head of one pane: its games or scenarios,
// scripts, rulepacks and themes are all files in folders, managed in one place.

export type TabOf<T extends string> = { id: T; label: string };

export const Tabs = <T extends string>({
  tabs,
  at,
  set,
}: {
  tabs: readonly TabOf<T>[];
  at: T;
  set: (tab: T) => void;
}) => (
  <div className="library-tabs" role="tablist" aria-label="Library">
    {tabs.map((tab) => (
      <button
        key={tab.id}
        role="tab"
        className="library-tab"
        aria-selected={tab.id === at}
        data-on={tab.id === at || undefined}
        data-tab={tab.id}
        onClick={() => set(tab.id)}
      >
        {tab.label}
      </button>
    ))}
  </div>
);
