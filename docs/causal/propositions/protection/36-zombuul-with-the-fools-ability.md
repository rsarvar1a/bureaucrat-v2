# Proposition 36: A Zombuul with the Fool's ability

[Theory](../../theory.md) · [Library](../../library.md) · [All propositions](../README.md)

## Scenario

The Boffin gives the Zombuul the Fool's ability. The Zombuul is executed, and nothing protects them. Both of the player's abilities say what happens "the 1st time you die".

## Questions

1. How many times can this player be killed before they die?
2. Does it matter which ability answers the first death?

## Candidate answers

- **Once, either way.** The first death is the first time for both abilities.
- **Twice, either way.** Each ability counts its own first time, and one being used leaves the other.
- **It depends which answers.** The Fool's first: two escapes. The Zombuul's first: the player registers as dead, the Fool's ability takes that for a death, and there is one. *(Proved.)*

## Formal statement

**Instances and fields**

| Name | What | Holder | Source | Binding |
|---|---|---|---|---|
| `bof` | Boffin | Bof | token | printed |
| `zom` | Zombuul (its escape once) | Zom | token | printed |
| `foo` | Fool (once) | Zom | `bof` | bound |
| `z` | Zom registers as dead | | `zom` | created when `zom`'s escape answers |

**Hypotheses**

- H1. Bof and Zom are alive at the start; `bof`, `zom` and `foo` are functional whenever a kill below is judged; `¬spent(zom)`, `¬spent(foo)`.
- H2. `Kill(Zom, execution)` happens at `t1 < t2 < t3`, on three days. No protection lies on Zom, and no other replacement is in play.
- H3a. At `t1` the Storyteller has `foo` answer. H3b (the variant). At `t1` the Storyteller has `zom` answer.

**Claim.** Under H3a: `Survived` at `t1` and at `t2`, and `Die(Zom, execution)` at `t3`. Under H3b: `Survived` at `t1`, with `spent(foo, t1)`, and `Die(Zom, execution)` at `t2`.

## State at each tick

H3a, the Fool's escape answers first:

![a t1](../img/36-a-t1.svg)

![a t2](../img/36-a-t2.svg)

![a t3](../img/36-a-t3.svg)

H3b, the Zombuul's escape answers first:

![b t1](../img/36-b-t1.svg)

![b t2](../img/36-b-t2.svg)

## Proof

1. The kill at `t1` is not stopped, so it opens the replacements Zom holds, judged at `t1 − 1`: both functional and unspent. The Storyteller chooses which answers. [K4, P10, H1, H2]
2. Under H3a, `foo` replaces the kill by nothing and is spent. Zom is alive and registers so. [Fool, theory 9; P1, H3a]
3. `zom`'s escape is not spent by this. [L35]
4. At `t2` the kill opens `zom`'s escape alone: functional and unspent. Zom lives and registers as dead from `t2`; it is spent. [K4, L11, G7]
5. At `t3` nothing stops or replaces the kill. Zom is alive in truth, so it is a kill of a living player: `Die(Zom, execution)`. [K1, K5]
6. Under H3b, `zom`'s escape answers at `t1`: Zom lives, registers as dead from `t1`, and it is spent. [K4, H3b; G7]
7. `foo` reads its own holder as any reader does, and reads a death: its occasion runs with nothing to replace, and it is spent. [G2, L35]
8. At `t2` nothing stops or replaces the kill: `Die(Zom, execution)`. [K5, steps 6 and 7] ∎

**Remark.** The Fool's almanac has a Fool whom another ability saved keep their escape; step 3 is that, said of the Zombuul. Step 7 is the other half: what an ability knows of its holder is how they register, and the Zombuul's escape is itself a registration. So the order is not a formality, and nothing fixes it: the Storyteller chooses, and both lines are legal play. Another player's ability falls for the same appearance (Proposition 37).
