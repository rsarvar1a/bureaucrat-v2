# Official character data

Everything here comes from The Pandemonium Institute's release repository,
<https://github.com/ThePandemoniumInstitute/botc-release>, under the Community Created Content
Policy, and is as published:

- `roles.json`: every official character (id, name, team, edition, ability, flavor, reminder
  tokens, the two night reminders, whether it changes setup).
- `nightsheet.json`: the first-night and other-night order by id, with `dusk`, `minioninfo`,
  `demoninfo` and `dawn` as markers.
- `jinxes.json`: the jinxes, each listed once under one of its two characters.
- `icons.json`: the commit the rest was read at and the path of every character icon in it. Neither
  the bot nor the grimoire's site reads an icon. `frontend/grimoire/scripts/build-official-pack.ts` downloads
  them at that commit, on one's own machine, into a rulepack that is never committed or deployed.

Refresh all four from the repository root, then run the tests:

```sh
bun frontend/shared/clocktower/data/refresh.ts
```
