---
id: hermit
name: Hermit
type: outsider
ability: "You have the ability of every other Outsider on the script, each bound to this one; one that works even if dead is kept while you are dead. [-0 or -1 Outsider: the token removed may be the Hermit's own]"
flags: [setup, standing]
outside: [setup, registration, jinx, storyteller, night-order, madness, win, other]
---

# Hermit

## Official ability

> You have all Outsider abilities. [-0 or -1 Outsider]

## Formal ability

> You have the ability of every other Outsider on the script, each bound to this one; one that works even if dead is kept while you are dead. [-0 or -1 Outsider: the token removed may be the Hermit's own]

- **"every other Outsider on the script"**: the almanac's reading of "all Outsider abilities": not the Hermit's own, and none from off the script.
- **"each bound to this one"**: "have" is a standing grant (P5, R3): the granted abilities work only while the Hermit ability functions.
- **"one that works even if dead is kept while you are dead"**: the almanac's ruling, written out because the theory gives the opposite (see Almanac 3).
- **"the token removed may be the Hermit's own"**: the almanac lets the Hermit's setup change remove the Hermit.

## Instance

- Flags: `setup`, `standing`.
- For each Outsider ability o on the script other than the Hermit's: `new y_o [o, holder(x), x, bound]` (P5).
- Setup: the Storyteller may replace one Outsider token with a Townsfolk token.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| setup | The Storyteller chooses whether to remove one Outsider token (possibly the Hermit's) and add a Townsfolk token. | The bag changes. |
| `onInstantiation` | For each other Outsider ability o on the script: `new y_o [o, holder(x), x, bound]` (P5). No `Tell`. | None of its own. |
| those of each y_o | As that Outsider's entry gives. | As that Outsider's entry gives, while y_o is functional (L4). |

## Experiential

Nothing of its own. The holder is shown the experiential of every other Outsider on the script at once, each as its own entry gives it: with the Butler on the script, woken each night and asked for a player other than themself; with the Drunk on the script, shown a Townsfolk token instead of the Hermit's and that Townsfolk's experiential. A droisoned Hermit is shown all of the same (A6, R9); every granted ability is suspended (A5).

## Almanac

1. The Hermit has the ability of every other Outsider on the script, all at once, and of no Outsider that is not on the script. [P5]
2. On a script with more than 4 Outsiders the Hermit has all of them. [P5]
3. When the Hermit dies, a granted ability that works when dead (the Recluse's) is kept and the others are lost. [A2, R60, L48]
4. A Hermit with the Drunk ability does not know they are the Hermit; the other granted abilities function as normal. [outside: other]
5. A Hermit with the Recluse ability may register as another character. [outside: registration]
6. A jinx on any Outsider on the script applies to the Hermit. [outside: jinx]
7. In setup the Storyteller may remove one Outsider token and add a Townsfolk token. The token removed may be the Hermit's: the Hermit is then not in play and may be shown to the Demon as a bluff. [outside: setup]
8. Each granted ability is run as its Outsider would be: its night wakes, its reminders. [P1; outside: night-order]
9. The Hermit may hold the ability of an Outsider who is also in play: two instances of one ability with different holders. [theory 2.2, identity]
10. Where two granted abilities clash, the Storyteller makes a rule to settle it and tells the group (for Butler with Zealot: the Hermit must vote when their master votes). [outside: storyteller]
11. A Hermit with the Klutz, Butler and Recluse abilities chooses a master each night; may be shown to a Ravenkeeper as a Demon; and when executed chooses a player as the Klutz, losing the game if that player is evil. The Klutz ability acts although the Hermit is then dead: its occasion is judged at the tick before the death. [E3, P2; outside: registration, win]
12. A Hermit with the Drunk, Mutant and Sweetheart abilities is woken as the Townsfolk they were shown, to no effect; may be executed for being mad about being an Outsider; and on dying makes a player drunk. [E3, P2, P3; outside: madness, other]

## Outside the theory

- **setup**: removing an Outsider token, the Hermit's included.
- **registration**: the Recluse ability held through the Hermit.
- **jinx**: jinxes inherited from every Outsider on the script.
- **storyteller**: the rule made up when two granted abilities clash.
- **night-order**: when each granted ability is called.
- **madness**: the Mutant ability held through the Hermit.
- **win**: the Klutz ability held through the Hermit.
- **other**: a holder who is shown a character that is not theirs (the Drunk ability), so does not know which abilities they hold.
