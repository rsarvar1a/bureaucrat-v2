# Stats views

All three are ephemeral and bound to the guild (`entityId`). Logic that can be tested without a socket
is in `games/stats/`.

### `statsconfig`

`/stats config`. The normalization threshold on a stepper; each press needs `server.manage`.

### `statsranking`

`/stats ranking`. Every Player and Storyteller with a result on record, sorted and paged per viewer, as
a table whose optional columns (`columns.ts`) the viewer picks. `asciiTable` narrows a table that would
not fit a code block's line: short headers first, then cutting names.

### `statsmessages`

`/stats messages`. Games and Users tabs over the rollups, which `refreshMessageStats` brings up to date
on each render. Renderers are in `messages/`, and the strip in `tabs.ts`. The Users tab is at the
five-row limit, so direction and paging share the strip's row: strip, sort, roles, columns, Dismiss.

Both lists can be narrowed to humans, bots (seats played by a program, ADR-008) or both
(`games/stats/kinds.ts`). The ranking has a dropdown for it; the Users tab has no row to spare, so its
roles dropdown carries the two kinds as further options, and a group with nothing picked counts whole.
