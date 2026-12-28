# Proposition 17: Three in a ring

[Theory](../../theory.md) · [Library](../../library.md) · [All propositions](../README.md)

## Scenario

Three players, A, B and C, each hold an ability that droisons a player they choose. A droisons B. Then C droisons A, which frees B. Then B, working again, droisons C. Later, B's effect runs out.

**With real characters.** A is the Courtier, B the Poisoner, C the Philosopher. Night 1: the Courtier chooses the Poisoner, who is drunk for three nights and days (`Eab`). Night 2, in night order: the Philosopher chooses Courtier, so the real Courtier is drunk (`Eca`) and the Poisoner is sober again; then the Poisoner, now working, chooses the Philosopher (`Ebc`). At dusk the next day the Poisoner's poison ends.

## Questions

1. After B's choice, who is droisoned?
2. Each effect's source is stopped by another of the three. Why does any of them hold?
3. How does it end?

## Candidate answers

- **It goes round for ever.** C poisoned frees A, A drunks B, B drunk frees C, C drunks A…
- **B's choice does nothing.** No arrangement in which only working abilities have effects is consistent, so the choice that closed the ring is used up without effect. *(An earlier draft of the theory. Rejected: it lets the Philosopher escape, and it treats a ring of three differently from the ring of one in Proposition 4.)*
- **Everyone is droisoned, until something outside the ring breaks it.** The three effects hold each other's sources down, and so sustain themselves. When one runs out, what is left is an ordinary chain with one answer. *(This is what the theory proves.)*

## Formal statement

**Instances**

| Name | Ability | Holder | Source | Binding | Flags |
|---|---|---|---|---|---|
| `a` | droisons a chosen player | A | token | printed | |
| `b` | droisons a chosen player | B | token | printed | |
| `c` | droisons a chosen player | C | token | printed | |

**Fields.** `Eab = droison(B) [a]`, `Eca = droison(A) [c]`, `Ebc = droison(C) [b]`.

**Hypotheses**

- H1. A, B and C hold the characters of `a`, `b` and `c` and are alive throughout. The instances are created by `t0` and never replaced. No field is live at `t0`.
- H2. At `t1`, A chooses B. At `t2`, C chooses A. At `t3`, B chooses C. At `t4`, `Ebc` expires. No other field expires.

**Claim (i).** With `Eab`, `Eca` and `Ebc` all live, the one stable set is all three.

**Claim (ii).** `Active(t1) = {Eab}`, `Active(t2) = {Eca}`, `Active(t3) = {Eab, Eca, Ebc}` with A, B and C all droisoned, and `Active(t4) = {Eca}` with only A droisoned.

## State at each tick

![t1](../img/17-t1.svg)

![t2](../img/17-t2.svg)

![t3](../img/17-t3.svg)

![t4](../img/17-t4.svg)

## Proof

**Of (i).**

1. Each source is printed and its holder is alive, so for any set S, `Functional[S]` of a source holds iff its holder is not droisoned in S. [L3, H1]
2. Each player is the target of exactly one of the fields. So `HoldsDown[S](e,f)` holds iff e and f are in S and e's target holds f's source: only `(Eca, Eab)`, `(Eab, Ebc)` and `(Ebc, Eca)` can be so related. [A9, A8, step 1]
3. A ring of `HoldsDown` therefore needs all three, so in a proper subset no field sustains itself. [step 2]
4. In a proper subset S, then, each field is in S exactly when its source's holder is not droisoned in S: `Eab ∈ S ↔ Eca ∉ S`, `Ebc ∈ S ↔ Eab ∉ S`, `Eca ∈ S ↔ Ebc ∉ S`. Chaining them, `Eab ∈ S ↔ Eab ∉ S`. No proper subset is stable. [A9, step 3]
5. In the full set every holder is droisoned, no source functions, and removing any one field frees the next one's source: the three `HoldsDown` relations of step 2 all hold and close a ring. Each field sustains itself, and none is out. Stable. [A9, L19] ∎

**Of (ii).**

1. At `t0` nobody is droisoned, so all three instances are functional. [L10, L3]
2. The choice at `t1` is valid and creates `Eab`. `S0 = {Eab}`: A is not droisoned, so `Functional[S0](a)`. Stable. `Active(t1) = {Eab}`, and B is droisoned. [P3, A10, A9]
3. `Functional(c,t1)`, so the choice at `t2` is valid and creates `Eca`. [L3, P3]
4. Settling at `t2`. `S0 = {Eab, Eca}`. [A10]
   - `Eab ∈ S0`: A is droisoned by `Eca`, so `¬Functional[S0](a)`. `Eab` holds nothing down in `S0` (its target B sources no field of `S0`), so it is on no ring. It violates A9. Remove it: `S1 = {Eca}`.
   - `Eab ∉ S1` and `¬Functional[S1](a)`. `Eca ∈ S1` and C is not droisoned. Stable.
   - `Active(t2) = {Eca}`: A is droisoned, B is not.
5. `Functional(b,t2)`, so the choice at `t3` is valid and creates `Ebc`. [L3, P2, P3]
6. Settling at `t3`. `S0 = {Eca, Ebc}`; the live fields, oldest first, are `Eab`, `Eca`, `Ebc`. [A10]
   - `S0`: `Eca` is in and C is droisoned by `Ebc`; no ring closes without `Eab`. Violates. Remove: `S1 = {Ebc}`.
   - `S1`: `Eab` is out and A is not droisoned. Violates. Add: `S2 = {Eab, Ebc}`.
   - `S2`: `Ebc` is in and B is droisoned; no ring. Violates. Remove: `S3 = {Eab}`.
   - `S3`: `Eca` is out and C is not droisoned. Violates. Add: `S4 = {Eab, Eca}`.
   - `S4`: `Eab` is in and A is droisoned; no ring. Violates. Remove: `S5 = {Eca}`.
   - `S5`: `Ebc` is out and B is not droisoned. Violates. Add: `S6 = {Eca, Ebc} = S0`.
   - The procedure has revisited a set. [A10 step 1]
7. `Active(t3)` is a set stable at `t3`, and there is one: `{Eab, Eca, Ebc}`. [A10 step 2, Claim (i)]
8. A, B and C are droisoned at `t3`, and none of `a`, `b`, `c` is functional. [A8, A5]
9. At `t4`, `¬Live(Ebc)`. [A7, H2]
10. Settling at `t4`. `S0 = {Eab, Eca}`, as in step 4: `Active(t4) = {Eca}`. A is droisoned; B and C are not. [A10] ∎

**Remark (the ring is not chosen, it is closed).** Nobody chooses while droisoned here. Each choice is made by a working ability and judged before it is made (P2). The ring exists only from the moment its last field does.

**Remark (odd and even).** A ring of an odd number of such fields has one stable set, the whole ring. A ring of two (Proposition 12) has three: either field alone, or both; the game stays in the one it was in.

**Remark (a Pukka in the ring).** Let B be the Pukka: Courtier chooses Pukka on night 1; on night 2 the Philosopher chooses Courtier and the Pukka then poisons the Philosopher. The Pukka's poison has no dusk: it ends as part of the Pukka's next working choice. On night 3 the Pukka chooses while drunk, so nothing is poisoned, nobody dies and the old poison stays (the almanac: "that player does not die. But when the Pukka sobers up, the poison resumes"). The ring holds through night 3. At dusk of day 3 the Courtier's three nights and days end: the Pukka is sober, its poison on the Philosopher is an ordinary working one, and the Courtier is sober. On night 4 the Pukka chooses, and the Philosopher dies. The Pukka's deferred death is not yet in the theory; the fields are.
