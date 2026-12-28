# Proposition 41: Two Minstrels

[Theory](../../theory.md) · [Library](../../library.md) · [All propositions](../README.md)

## Scenario

A Pixie has gained the Minstrel's ability, and a Philosopher has chosen it. Both are sober. A Minion dies by execution. That night an Apprentice with the Acrobat's ability, a Traveller, chooses a player.

## Questions

1. Each Minstrel makes the other drunk, and a drunk Minstrel makes nobody drunk. Who is drunk?
2. Does the Acrobat die if they choose the Pixie? The Philosopher? Anyone else?

## Candidate answers

- **Only one Minstrel's music plays.** Consistent, but nothing says which, and the two fired together.
- **They cancel: the two are drunk and the town is sober.** What follows if the drunkenness is counted player by player: only the two pieces that hold each other down would last.
- **Everyone is drunk, the two Minstrels included.** Each effect is one thing, and each keeps the other's source down, so both hold whole. The Acrobat dies whoever they choose, short of another Traveller. *(Proved.)*

## Formal statement

**Instances and fields**

| Name | What | Holder | Source | Binding |
|---|---|---|---|---|
| `pix` | Pixie | Pix | token | printed |
| `xm` | Minstrel | Pix | `pix` | bound |
| `phi` | Philosopher | Phi | token | printed |
| `ym` | Minstrel | Phi | `phi` | semi |
| `acr` | Acrobat | App, a Traveller | `app` | bound |
| `X` | droison of every non-Traveller but Pix | | `xm` | until dusk tomorrow |
| `Y` | droison of every non-Traveller but Phi | | `ym` | until dusk tomorrow |

**Hypotheses**

- H1. At `t1 − 1` no field is live; Pix, Phi and App are alive; `xm`, `ym` and `acr` are functional.
- H2. At `t1`, by day, `Die(Min, execution, t1)`, Min registering as a Minion.
- H3. At `t2 > t1`, that night, App chooses a player p who is not a Traveller. No other field is created before `t2`.

**Claim (i).** With `X` and `Y` both live and no other field, `{X}`, `{Y}` and `{X, Y}` are stable, and `∅` is not.

**Claim (ii).** `Active(t1) = {X, Y}`: every player who is not a Traveller is droisoned from `t1`, Pix and Phi among them.

**Claim (iii).** `Die(App, acr)` follows the choice at `t2`, whichever such p is chosen.

## State at each tick

![t0](../img/41-t0.svg)

![t1](../img/41-t1.svg)

![t2](../img/41-t2.svg)

## Proof

1. The death opens both Minstrels' occasions, judged at `t1 − 1`: both functional. Their effects are applied together at `t1`: `X` and `Y` are created. [P9, P10, P14, H1, H2]
2. Each is one field on every player it names. [A8]
3. (i) In `{X}`: Phi is droisoned, so `ym` does not function and `Y` is rightly out; Pix is sober, `xm` functions, `X` is rightly in. `{Y}` likewise. In `∅` both sources function and both fields should be in. [A9]
4. In `{X, Y}`: neither source functions. Without `X`, Phi is sober and `ym` functions; without `Y`, `xm` does. So each holds the other's source down, and each sustains itself. [A9, L19]
5. (ii) `S0 = {X, Y}`, both being new. By step 4 no field violates A9, so `Active(t1) = {X, Y}`, with no choice for the Storyteller. [A10]
6. Every player named by either is droisoned: all who are not Travellers. [A8, step 2]
7. (iii) App is a Traveller, so neither field is on App and `acr` functions at `t2 − 1`. The chosen p is droisoned, so the Acrobat's holder dies. [H3, step 6; Acrobat's text; K5] ∎

**Remark.** The answer turns on step 2. Were the Minstrel's drunkenness a separate effect on each player, only the part of each on the other Minstrel would lie on the ring, the rest would lapse with its source (A9: held down from outside a ring), and the town would be sober. It is one effect, which is how the table keeps it: one reminder, "Everyone Is Drunk". Had one Minstrel fired first, the second would have been judged drunk and made nothing, and only the first would play (Proposition 12 is that history). Both end together at dusk tomorrow.
