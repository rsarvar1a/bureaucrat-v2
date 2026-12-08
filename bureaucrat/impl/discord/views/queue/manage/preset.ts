import { text, separator, linear, select, selectRow } from '../../../../../engine/discord/elements';
import type { ViewRow } from '../../../../../engine/discord/views/types';
import type { QueueEntry } from '../../../../../schema/core/queues.sql';
import { GROUPS, groupOf, groupOptions, isPreset, presetOptions, type GroupKey } from '../../../games/presets';
import { S } from '../../../../../strings';

type Entry = typeof QueueEntry.$inferSelect;

export type PresetState = {
  /** The kind picked on the Preset tab while its preset is still to be chosen. */
  presetGroup?: GroupKey | null;
};

export const NO_PRESET = 'none';

/**
 * What the entry's game starts from, picked here so hopefuls can read it on
 * the card before there is a game: a kind, then a preset of that kind where
 * it has several.
 */
export const renderPreset = <S extends PresetState>(view: ViewRow<S>, entry: Entry): Parameters<typeof linear> => {
  const id = (action: string) => view.customId(action as Parameters<typeof view.customId>[0]);
  const current = isPreset(entry.preset) ? entry.preset : null;
  const group = view.state?.presetGroup ?? (current ? groupOf(current) : null);
  // A kind just picked shows no preset of another kind as chosen.
  const shown = current && group === groupOf(current) ? current : null;

  return [
    text(S.presets.entryTitle(entry.title)),
    text(S.presets.entryIntro),
    text(
      shown
        ? S.presets.picked(S.presets.catalogue[shown].label, S.presets.catalogue[shown].detail)
        : S.presets.entryLine(current ? S.presets.catalogue[current].label : null),
    ),
    separator(),
    selectRow(
      select(id('preset-group'), S.presets.pickGroup).addOptions([
        { ...S.presets.entryNone, value: NO_PRESET, default: !group },
        ...groupOptions().map((option) => ({ ...option, default: option.value === group })),
      ]),
    ),
    ...(group && GROUPS[group].length > 1
      ? [
          selectRow(
            select(id('preset'), S.presets.pick).addOptions(
              presetOptions(group).map((option) => ({ ...option, default: option.value === shown })),
            ),
          ),
        ]
      : []),
  ];
};
