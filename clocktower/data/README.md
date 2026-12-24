# Official character data

Everything here comes from The Pandemonium Institute's release repository,
<https://github.com/ThePandemoniumInstitute/botc-release>, under the Community Created Content
Policy, and is as published:

- `roles.json`: every official character (id, name, team, edition, ability, flavor, reminder
  tokens, the two night reminders, whether it changes setup).
- `nightsheet.json`: the first-night and other-night order by id, with `dusk`, `minioninfo`,
  `demoninfo` and `dawn` as markers.
- `jinxes.json`: the jinxes, each listed once under one of its two characters.
- `icons.json`: the commit the rest was read at and the path of every character icon in it. The
  bot reads none of the icons from here; the grimoire downloads them at that commit when it is
  built (`grimoire/scripts/sync-icons.ts`), so a build never asks GitHub's API for anything.

Refresh all four from the repository root, then run the tests:

```sh
bun clocktower/data/refresh.ts
```
