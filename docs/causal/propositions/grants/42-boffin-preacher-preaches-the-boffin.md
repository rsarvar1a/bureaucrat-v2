# Proposition 42: The Demon preaches its own Boffin

[Theory](../../theory.md) · [Library](../../library.md) · [All propositions](../README.md)

## Scenario

A Boffin gave the Demon the Preacher's ability. On an earlier night the Demon chose the Witch, who has had no ability since. Tonight the Demon chooses the Boffin.

## Questions

1. With no Boffin ability there is no Preacher ability, so no preaching, so the Boffin has their ability, so the Demon is the Preacher again. Does it go round?
2. What does the Demon end up with?
3. What of the Witch?

## Candidate answers

- **It goes round for ever.**
- **Nothing happens.** The choice contradicts itself, so it has no effect.
- **It sticks.** The mark holds itself up, as a Sailor's own drunkenness does: the Boffin and the Demon are both without for good. *(What follows if "has no ability" is treated as drunkenness. Rejected by ruling, R49.)*
- **The Preacher ability is gone and its marks with it; the Boffin gives the Demon a new ability.** Removing is not suspending: the mark ended its own source, and an effect whose source has ended is over. *(Proved. The official ruling.)*

## Formal statement

**Instances and fields**

| Name | What | Holder | Source | Binding |
|---|---|---|---|---|
| `imp` | Imp | Dem | token | printed |
| `bof` | Boffin | Bo | token | printed |
| `pre` | Preacher | Dem | `bof` | bound |
| `wit` | Witch | Wi | token | printed |
| `new` | a good ability g′ not in play | Dem | `bof` | bound, created at `t1` |
| `W` | removal of Wi | | `pre` | no expiry |
| `E` | removal of Bo | | `pre` | no expiry, created at `t1` |

**Hypotheses**

- H1. Dem is the Demon, Bo the Boffin, Wi the Witch; all are alive throughout. `bof` and `pre` are created by `t0`.
- H2. `Active(t0) = {W}`, and no other field is live: `wit` is a husk; `bof` and `pre` are functional.
- H3. At `t1`, by night, `pre` is called and Dem chooses Bo, who registers as a Minion.

**Claim.** At `t1`: Bo is told the Preacher chose them; `pre` is gone, for good; neither `E` nor `W` is live, and no field is in force; `bof` and `wit` are functional; Dem holds a fresh instance `new` of an ability g′ the Storyteller chooses, and Bo and Dem are told g′.

## State at each tick

![t0](../img/42-t0.svg)

![t1](../img/42-t1.svg)

## Proof

1. `pre` is called and judged at `t1 − 1`: functional. Its effect is applied: `E` is created, and Bo is woken and told. [P1, P3, P7, H2, H3]
2. `pre` is bound to `bof`, an instance of Bo's: it is gone at `t1`, before anything is settled, and for good. [A11, A2, A3, L39]
3. `E` and `W` have a source that is not instantiated: neither is live, so neither is in force. [A7, L8]
4. Nothing removes Bo or Wi, both are alive, and no droison field is live: `bof` and `wit` are functional, the same instances as before, with their `Met` and `spent`. [A4, A6, L41]
5. `bof` is functional at `t1` and its gift is gone: the grant is owed and made. The Storyteller chooses g′, `new` is created bound to `bof`, and Bo and Dem are told. [P5d, P6a, L40]
6. `pre` is never instantiated again and `E` is live at no later tick, so nothing repeats. [A3, L39] ∎

**Remark.** Compare Proposition 4, where the Demon's Philosopher makes drunk the Alchemist it comes from. Drunkenness suspends: the source still exists, so the effect is live and holds itself up (R8). Removal ends what is bound to the removed ability, here the mark's own source. At the end of no tick is the Boffin without their ability; the gift did not survive all the same. The selection of g′ is free among good characters not in play, and the text does not rule out the Preacher again: it would be a new instance, with no marks.
