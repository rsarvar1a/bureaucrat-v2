# Proposition 40: The Imp kills themself with a Scarlet Woman in play

[Theory](../../theory.md) · [Library](../../library.md) · [All propositions](../README.md)

## Scenario

Six players are alive, among them the Imp, the Scarlet Woman and the Baron. At night the Imp chooses themself. Everyone is sober.

## Questions

1. May the Storyteller make the Baron the new Imp?
2. Can both Minions become Imps?
3. Had the Scarlet Woman been poisoned, who may become the Imp?

## Candidate answers

- **Either Minion, or both.** Two abilities fire on the death, and each makes a Demon.
- **The Scarlet Woman, and only her.** The Imp's ability leaves the Storyteller a choice of Minion; the Scarlet Woman's fixes one. The choice agrees with it, and the one change satisfies both. Poisoned, she is a Minion like any other and the choice is free. *(Proved; the almanac's ruling.)*

## Formal statement

**Instances**

| Name | Ability | Holder | Source | Binding |
|---|---|---|---|---|
| `imp` | Imp | Imp | token | printed |
| `sw` | Scarlet Woman | Sca | token | printed |
| `bar` | Baron | Bar | token | printed |
| `imp2` | Imp | the new Imp | token | printed, created at `t1` |

**Hypotheses**

- H1. At `t1 − 1` six players who are not Travellers are alive; `imp` is functional.
- H2. At `t1`, `Die(Imp, imp, t1)`: the Imp chose themself, and nothing stopped or replaced the kill.
- H3a. `Functional(sw, t1 − 1)`. H3b (the variant). `Droisoned(Sca, t1 − 1)`.

**Claim.** Under H3a: `Change(Sca, Imp)` at `t1`, `character(Bar)` is unchanged, and one player is the Imp. Under H3b: the Storyteller chooses Sca or Bar, and that one player becomes the Imp.

## State at each tick

H3a, the Scarlet Woman working:

![a t0](../img/40-a-t0.svg)

![a t1](../img/40-a-t1.svg)

H3b, the Scarlet Woman poisoned:

![b t0](../img/40-b-t0.svg)

![b t1](../img/40-b-t1.svg)

## Proof

1. The death opens two occasions: the Imp's own ("a Minion becomes the Imp", the Minion being the Storyteller's choice among those alive) and the Scarlet Woman's. Both are judged at `t1 − 1`. [P9, P10; E6]
2. Under H3a both are functional, with five or more alive; their effects are applied together at `t1`. [H1, H3a; P14]
3. The Scarlet Woman's effect fixes its player: Sca. The Imp's leaves a choice that the other fixes, so the choice is Sca. [P14; Scarlet Woman, theory 9]
4. One `Change(Sca, Imp)` is both effects: `sw` is replaced, `imp2` is created, and Bar is untouched. [E5]
5. Under H3b the Scarlet Woman's effect is not applied. The Imp's choice is then free among the alive Minions, Sca and Bar. [P3, H3b; E6] ∎

**Remark (the Fang Gu).** A Fang Gu's jump names its own new Demon, the Outsider it chose, so there is no choice to bring into line: by these rules the Outsider becomes a Fang Gu and a working Scarlet Woman becomes another. The game stops that with a jinx ("if there would be two Demons, one of which was the Scarlet Woman, the Scarlet Woman remains the Scarlet Woman"), which belongs to the rulepack. Where no jinx speaks, two Demons is the answer (Proposition 37).
