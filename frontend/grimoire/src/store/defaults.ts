import { owesScripts } from '@shared/library/kept';
import { useLibrary } from './library';
import { bundledPacks, usePacks } from './packs';
import { useSettings } from './settings';

let again: ReturnType<typeof setTimeout> | undefined;

/**
 * What the site hands a browser, filed where it can be found: the preset themes in "Default
 * themes", the rulepacks the site carries in "Default rulepacks", and a copy of each script of
 * every rulepack kept in "Default scripts". Each is filed once (`shared/library/kept.ts`), so what
 * is moved or thrown away afterwards stays so.
 */
const give = async (tries: number): Promise<void> => {
  const library = useLibrary.getState;
  library().giveThemes(
    useSettings
      .getState()
      .themes.map((theme) => theme.id)
      .filter((id) => id.startsWith('preset:')),
  );
  const carried = new Set((await bundledPacks().catch(() => [])).map((info) => info.key));
  const { installed, loaded, file } = usePacks.getState();
  const here = new Set(installed.map((info) => info.key));
  // One of the site's that has been removed is filed afresh when it is added again.
  library().givePacks(
    [...here].filter((key) => carried.has(key)),
    [...carried].filter((key) => !here.has(key)),
  );
  let missed = false;
  for (const info of installed) {
    if (
      !owesScripts(
        library().given,
        info.id,
        info.scripts.map((script) => script.id),
      )
    )
      continue;
    // A pack added a moment ago may not be in storage yet: one in use is at hand, another is asked for again.
    const pack = loaded[info.id] ?? (await file(info.key));
    if (pack) library().giveScripts(pack.id, pack.scripts);
    else missed = true;
  }
  if (missed && tries > 0) {
    clearTimeout(again);
    again = setTimeout(() => void give(tries - 1), 800);
  }
};

/** Files the defaults now and whenever a rulepack is added. Answers how to stop. */
export const keepDefaults = (): (() => void) => {
  void give(3);
  const stop = usePacks.subscribe((now, before) => {
    if (now.installed !== before.installed) void give(3);
  });
  return () => {
    stop();
    clearTimeout(again);
  };
};
