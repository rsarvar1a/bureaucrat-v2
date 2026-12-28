---
id: bishop
name: Bishop
type: traveller
ability: "While this ability functions, players cannot nominate for execution: the Storyteller nominates instead, any number of players. Each day the Storyteller must nominate at least one player of the alignment opposite to yours."
flags: [standing]
outside: [voting, alignment, storyteller, travellers, other]
---

# Bishop

## Official ability

> Only the Storyteller can nominate. At least 1 opposing player must be nominated each day.

## Formal ability

> While this ability functions, players cannot nominate for execution: the Storyteller nominates instead, any number of players. Each day the Storyteller must nominate at least one player of the alignment opposite to yours.

- **"While this ability functions"**: a standing state: when the Bishop is exiled, players nominate again.
- **"for execution"**: calling for an exile is not affected.
- **"any number of players"**: as few or as many as the Storyteller wishes, subject to the next sentence.
- **"of the alignment opposite to yours"**: "opposing" is measured against the Bishop's alignment.

## Instance

- Flags: `standing`.
- Standing: `field storytellerNominates [x, none]` on the table (a name of our own; a field with no single target).

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `standing` | None. | Only the Storyteller nominates for execution. The nomination process of a day cannot end until a player of the alignment opposite to holder(x)'s has been nominated. |

## Experiential

Never woken and told nothing in private. Every player observes that the Storyteller makes the nominations. The almanac does not rule on a droisoned Bishop; the theory gives no effect then (P3).

## Almanac

1. The Storyteller makes the nominations for execution in place of the players, as few or as many as they wish. [outside: voting, storyteller]
2. Each day at least one nominee must be of the alignment opposite to the Bishop's; the Storyteller cannot end the nomination process before that. [outside: voting, alignment]
3. Who may vote, and how, is unchanged. [outside: voting]
4. Any player may still call for the Bishop or another Traveller to be exiled. [outside: travellers]
5. Which players are nominated is the Storyteller's choice. [E6; outside: storyteller]
6. Advice, not a rule: nominate about three to five players a day, and every alive player on the final day. [outside: storyteller]
7. When the Bishop is exiled, the players nominate normally for the rest of that day: the ability is a husk and its standing effect is off. [A4, A6; outside: travellers]

## Outside the theory

- **voting**: who may nominate, and when the nomination process may end.
- **alignment**: the opposing alignment.
- **storyteller**: the choice of nominees.
- **travellers**: exile, and calling for one.
- **other**: a field on the whole table.
