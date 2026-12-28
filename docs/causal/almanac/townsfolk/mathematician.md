---
id: mathematician
name: Mathematician
type: townsfolk
ability: "Each night, you are told how many players have had an ability work abnormally since dawn because of another character's ability: 0 or more."
flags: []
outside: [other, registration, protection, false-info, night-order, jinx]
---

# Mathematician

## Official ability

> Each night, you learn how many players’ abilities worked abnormally (since dawn) due to another character's ability.

## Formal ability

> Each night, you are told how many players have had an ability work abnormally since dawn because of another character's ability: 0 or more.

- **"you are told how many players"**: a count of players, not of events, and not which.
- **"since dawn"**: from the last dawn to the moment the Mathematician is called.
- **"0 or more"**: the domain of the telling; the sources give no upper bound.

## Instance

- Flags: none.
- Creates nothing.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `night` | `Wake`; `Tell` a number n ≥ 0. | None. Truth (P4): n is the number of players other than holder(x) one of whose abilities, since dawn, told something false that should have been true, or told something true that should have been false, or did not do what it should have, because of another character's ability. |

## Experiential

Each night: woken, shown a number of fingers, 0 upward.

## Almanac

1. An ability worked abnormally if, because of another character's ability, a telling was false that should have been true, or an effect that should have happened did not. [P3, P4; outside: other]
2. The telling is a number; which players is not told. [P4]
3. The Mathematician's own ability failing is not counted. [outside: other]
4. Being droisoned is not counted in itself; only an occasion whose outcome differed. A poisoned Empath told the true number is not counted; a poisoned Oracle told a false number is. [P4; outside: other]
5. A poisoned Snake Charmer who chooses a Townsfolk is not counted: nothing would have happened anyway. [P3; outside: other]
6. A poisoned Savant told two true statements is counted: one should have been false. [outside: other]
7. A Recluse registering as evil to the Chef is counted. [outside: registration]
8. A poisoned Soldier dying to the Demon is counted. [outside: protection]
9. With a Vortox in play the number told is itself false: six abnormal abilities may be told as 3. [outside: false-info]
10. The count covers dawn to the Mathematician's call and starts again after it. [outside: night-order]

## Outside the theory

- **other**: "abnormally": comparing what an ability did with what it would have done had it functioned, and naming the ability that caused the difference. P3 and P4 say what a non-functional occasion may do, not what it should have done.
- **registration**: misregistration as a cause of abnormality.
- **protection**: a protection that failed.
- **false-info**: the Vortox making this telling false.
- **night-order**: "since dawn".
- **jinx**: the jinxes below.

## Jinxes

- Chambermaid: the Chambermaid can detect if the Mathematician will wake tonight. [outside: jinx]
- Drunk: the Mathematician learns if the Drunk's ability yielded false information or failed to work properly. [outside: jinx]
- Lunatic: the Mathematician learns if the Lunatic attacks a different player than the real Demon attacked. [outside: jinx]
- Marionette: the Mathematician learns if the Marionette's ability yielded false information or failed to work properly. [outside: jinx]
