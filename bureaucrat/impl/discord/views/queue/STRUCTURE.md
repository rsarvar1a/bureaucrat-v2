## Views

The queue views are:

### `queue`

Implements a top-level queue. Its **Claim Slot** button is for the Storyteller whose entry is at
the front: that entry becomes a game and any others they hold stay queued. **Reorder Entries**
opens `qorder` for a Moderator or a Manager; **Lock**/**Unlock** is a Manager's hold
(`Queue.locked`): while it is on no claim goes through and no slot is offered, though entries still
join, and lifting it offers the slot to whoever is next.

A queue has a mode (`Queue.mode`, chosen at `/queues new`; `thread.ts`). In **threads** mode the
card is a message in a channel and every entry card sits in the one thread under it. In **channel**
mode the channel is the queue: the card is pinned there, the entry cards are messages beneath it,
and each entry card has a thread of its own for talking about that entry. Everything that posts an
entry card or an offer asks `entryHome` (`cards.ts`) where, never the panel's `threadId` directly.

### `queuemanage`

A tabbed management pane for a queue. **Description** edits the name and description, toggles entry previews on the card and
steps the bounceback: the position a game withdrawn with `/game withdraw` rejoins the queue at (the back when unset);
**Resources** steps the concurrency and the entries each Storyteller may hold, with `<<`/`>>` for
big jumps and `∞` below the minimum; **Category** picks the category its games are created in and
the archive they are filed in once ended (the server's default archive, from `/archives manage`,
when unset);
**Delete** removes the queue behind a confirm. Renderers live in `settings/`. The Category tab
also says where the queue lives, and **Promote to a channel…** turns a threads queue into a
channel queue behind a channel picker and a confirm (`promoteQueue`): one way, and the old entries
thread goes with what was said in it.

### `qadmin`

`/queues manage`, a Manager's pane over every queue of the server: **Settings** and **Entry order**
pick a queue from a dropdown and the pane _becomes_ that queue's `queuemanage` or `qorder` on the
same message (`ctx.become`), which then carries an **All queues** button back beside its Dismiss;
**Card order** arranges the cards of a channel's threads queues as a draft and applies it
(`reorderQueueCards`). Discord cannot reorder messages, so the queues trade messages: each panel is
pointed at the message its new place holds, its thread renamed, its entry cards posted again there.
Renderers live in `admin/`.

### `qorder`

A Moderator's or a Manager's pane that puts a queue's entries in order the way the seating pane
arranges seats: pick an entry, then move it to another's place, swap the two, or send it to either
end. Opened from the queue card, or as what `qadmin` becomes.

### `qentry`

Implements a queue entry from a prospective Storyteller. When the entry carries a script PDF, a
**Preview** button opens `gscriptpreview` (the game's page viewer, pointed at the entry's `Script`
row) so hopefuls can read the script before signing up.

### `qmanage`

A tabbed management pane for a queue entry. **Details** edits the title, description and start
date, sets the signup mode (open, applications or closed), bumps the entry, moves it to the back of
another queue with its card, signups and script (**Move to Queue…**, a Moderator's or a Manager's
and not its Storyteller's: `canModerateEntry`), and uploads, replaces
or removes a script PDF (a `Script` row owned by the entry, rasterised on upload, handed to the
game when the entry is claimed); **Signups** filters signups by role and accepts, declines or
resets them; **Delete** removes the entry behind a confirm. The tab strip is the `tabs` component; renderers live in `manage/`.

### `qoffer`

A public card in the entries thread when a slot opens: the Storyteller at the front of the queue
is asked to claim it or pass, and a pass asks the next entry.

### `qsignup`

A view to allow a server user to edit or delete their signup on a particular queue entry.

## Architecture

Queue views follow the hierarchy below:

```
? qadmin (becomes queuemanage or qorder)
* queue
    1 queuemanage
    1 qorder
    * qentry
        1 qmanage
        * qsignup
    ? qoffer
```
