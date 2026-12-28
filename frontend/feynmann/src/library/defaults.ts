// What the site hands a browser, filed where it can be found: the preset themes in "Default themes",
// the rulepack the site carries in "Default rulepacks", and a copy of each script of every rulepack
// kept in "Default scripts". Each is filed once (`shared/library/kept.ts`), so what is moved or
// thrown away afterwards stays so.

import { owesScripts } from '@shared/library/kept';
import { bundledPacks, storedPack } from '../packs';
import { useSettings } from '../settings/store';
import { useStore } from '../store';
import { useLibrary } from './store';

let again: ReturnType<typeof setTimeout> | undefined;

const give = async (tries: number): Promise<void> => {
  const library = useLibrary.getState,
    { installed, pack: open } = useStore.getState();
  library().giveThemes(
    useSettings
      .getState()
      .themes.map((theme) => theme.id)
      .filter((id) => id.startsWith('preset:')),
  );
  const carried = await bundledPacks().catch(() => []);
  const here = installed
    .filter((info) => carried.some((one) => one.id === info.id && (one.variant ?? '') === (info.variant ?? '')))
    .map((info) => info.id);
  // One of the site's that has been removed is filed afresh when it is added again.
  library().givePacks(
    here,
    carried.map((one) => one.id).filter((id) => !here.includes(id)),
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
    // A pack added a moment ago may not be in storage yet: the open one is at hand, another is asked for again.
    const pack = open.id === info.id ? open : await storedPack(info.id);
    if (pack) library().giveScripts(pack.id, pack.scripts ?? []);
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
  const stop = useStore.subscribe((now, before) => {
    if (now.installed !== before.installed) void give(3);
  });
  return () => {
    stop();
    clearTimeout(again);
  };
};
