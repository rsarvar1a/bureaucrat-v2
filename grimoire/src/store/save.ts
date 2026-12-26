/**
 * Saving a file the way a download is saved: the browser's own dialogue, to choose where it goes
 * and what it is called. Where a browser has none to offer a page (Firefox and Safari have not),
 * the file goes to the downloads folder under the suggested name, as it always did.
 */
export type Kind = { description: string; type: string; extension: `.${string}` };

export const KINDS = {
  games: { description: 'Grimoire games', type: 'application/json', extension: '.json' },
  state: { description: 'Grimoire gamestate', type: 'text/plain', extension: '.grimoire' },
  rulepack: { description: 'Grimoire rulepack', type: 'application/json', extension: '.json' },
  theme: { description: 'Grimoire theme', type: 'application/json', extension: '.json' },
  picture: { description: 'Picture', type: 'image/png', extension: '.png' },
} satisfies Record<string, Kind>;

type Writable = { write: (data: Blob) => Promise<void>; close: () => Promise<void> };
type Picker = (options: {
  suggestedName: string;
  types: { description: string; accept: Record<string, string[]> }[];
}) => Promise<{ createWritable: () => Promise<Writable> }>;

const download = (name: string, blob: Blob) => {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  URL.revokeObjectURL(url);
};

/**
 * Asks where to save, then writes what `make` gives. The dialogue is opened first and the
 * contents made after, since a browser lets a page open one only in the moment after a press, and
 * making a file can take longer than that. Answers false if the user thought better of it.
 */
export const saveFile = async (
  name: string,
  kind: Kind,
  make: () => string | Blob | Promise<string | Blob>,
): Promise<boolean> => {
  const picker = (window as { showSaveFilePicker?: Picker }).showSaveFilePicker;
  const blob = async () => {
    const made = await make();
    return made instanceof Blob ? made : new Blob([made], { type: kind.type });
  };
  if (picker) {
    try {
      const handle = await picker({
        suggestedName: name,
        types: [{ description: kind.description, accept: { [kind.type]: [kind.extension] } }],
      });
      const out = await handle.createWritable();
      await out.write(await blob());
      await out.close();
      return true;
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return false;
      // A dialogue that could not be opened (a frame that may not, say) is no reason to save nothing.
    }
  }
  download(name, await blob());
  return true;
};
