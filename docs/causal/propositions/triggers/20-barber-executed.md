# Proposition 20: A Barber is executed and the Demon swaps

[Theory](../../theory.md) · [Library](../../library.md) · [All propositions](../README.md)

## Scenario

The Barber, sober, is executed and dies. In that same tick the Demon chooses two players, and they swap characters. That night, before the Barber's entry on the sheet, the Poisoner poisons the dead Barber.

## Questions

1. The Barber's ability does not say "even if dead". When is the swap made: at the death, or at the Barber's place on the sheet that night?
2. Does poisoning the dead Barber before that place undo it, or stop it?
3. The Demon is the one who chooses. Does it matter whether the Demon is drunk?

## Candidate answers

- **No swap.** At the entry the ability is a husk, and poisoned besides.
- **The swap is made at the entry.** It was settled when the Barber died and is carried out at the Barber's place. *(The earlier reading, set aside by ruling R78.)*
- **The swap is made at the death.** Judged of a living, sober Barber, chosen and made in that tick. The entry is a reminder; nothing later bears on it. *(Proved.)*
- **Allowed unless the Demon is drunk.**

## Formal statement

**Instances**

| Name | Ability | Holder | Source | Binding |
|---|---|---|---|---|
| `bar` | Barber | Bar | token | printed |
| `dem` | a Demon's | Dem | token | printed |

**Hypotheses**

- H1. `Functional(bar, t1 − 1)`; Bar is alive at `t1 − 1`.
- H2. At `t1`, `Die(Bar, execution)`.
- H3. At `t1` the Demon chooses two players p and q, neither another Demon.
- H4. At `t2 > t1`, in the night, a droison field on Bar comes into force.
- H5. At `t3 > t2` the Barber's entry comes up.

**Claim.** At `t1`: `Change(p, character(q))` and `Change(q, character(p))`, whether or not `Droisoned(Dem, t1)`. Nothing at `t2` or `t3` changes either.

## State at each tick

![t0](../img/20-t0.svg)

![t1](../img/20-t1.svg)

![t2](../img/20-t2.svg)

![t3](../img/20-t3.svg)

## Proof

1. `onDeath(bar)` comes up at `t1`, judged at `t1 − 1`, where `bar` is functional. [P9, P10, H1, H2]
2. Everything the trigger does, it does at `t1`: the Demon's choice is an event of that tick, and the step is not finished without it. [P11, E6, step 1; Barber, theory 9; R78]
3. The Demon's choice is part of the Barber's effect, not an occasion of `dem`: no state of `dem` is judged. [P7; P11]
4. The two changes are made at `t1`. [E5, H3]
5. At `t2`, `Husk(bar)` and `Droisoned(Bar)`. Nothing of the trigger is left for either to bear on, and a change of character made is not a field that a source going out of function ends. [A4, H2; H4; P11; E5]
6. At `t3` the entry is a reminder: nothing comes up. [S2, H5] ∎

**Remark (why it is not judged, or made, at night).** Judging the swap at the Barber's place on the sheet would need the Barber to work when dead, which the text does not say, and a Barber poisoned after dying would then lose the swap. The almanac's own test, a player who dies and then becomes the Barber allows no swap, shows that what counts is being the Barber at the death. That is a trigger judged there, and by ruling (R78) resolved there: "Barber swap has to occur in the exact tick that the Barber is killed, there's no flexibility here." The official words "died today or tonight" say which deaths set it off, not that the swap waits for the night.
