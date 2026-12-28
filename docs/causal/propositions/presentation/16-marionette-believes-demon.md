# Proposition 16: A Marionette who believes they are the Demon

[Theory](../../theory.md) · [Library](../../library.md) · [All propositions](../README.md)

## Scenario

The Marionette thinks they are a good character. The Storyteller decides the good character is the Lunatic. A Lunatic thinks they are a Demon, so the Marionette is shown the Imp token and woken each night to choose a victim. They sit beside the real Imp.

## Questions

1. May the Storyteller do this? The Marionette "thinks they are a good character", and the Imp is not one.
2. What is this player: which character, which alignment, and what do they take themself for?
3. Does the real Demon learn that this player is a Lunatic, and whom they attack?

## Candidate answers

- **Not allowed.** The Marionette must believe they are good; believing they are the Demon breaks the ability's own words.
- **Allowed, and they are in effect a Lunatic.** The real Demon is told who they are and whom they choose, as with any Lunatic.
- **Allowed, by way of the Lunatic.** The condition is on the character selected, which is the Lunatic and is good. What they are shown is what a Lunatic is shown. They are the Marionette and evil; they take themself for the Imp. Nothing of the believed Lunatic reaches the real Demon; the Marionette's own ability tells the Demon who they are. *(This is what the theory proves.)*

## Formal statement

**Instances**

| Name | Ability | Holder | Source | Binding | Flags |
|---|---|---|---|---|---|
| `mar` | Marionette | Mar | token | printed | |
| `lun` | Lunatic | Mar | `mar` | semi | phantom |
| `im2` | Imp | Mar | `lun` | semi | phantom |
| `imp` | Imp | Dem | token | printed | |

**Hypotheses**

- H1. `character(Mar) = Marionette`, `alignment(Mar) = evil`. `character(Dem) = Imp`. Both are alive and no field is live. `Mar ∈ neighbours(Dem)`.
- H2. The Marionette's constraint is K(g): g is a good character. The Lunatic's is K'(g'): g' is a Demon. The Lunatic is a good character; the Imp is a Demon.
- H3. At `t0`, `mar` and `imp` are created. The Storyteller selects Lunatic for `mar` and then Imp for `lun`.

**Claim.** At `t0`: the selections are permitted; `lun` and `im2` present and are never functional; `shown(Mar) = Imp`, while `character(Mar) = Marionette` and `alignment(Mar) = evil`. Mar is told "you are the Imp" and nothing else about who they are. Dem is told who the Marionette is, by `mar`, and is told nothing by `lun`.

## State at each tick

![t0](../img/16-t0.svg)

## Proof

1. `Functional(mar,t0)` and `Functional(imp,t0)`. [L3, H1]
2. `onInstantiation(mar)` runs. [E2, P1, step 1]
3. Selecting Lunatic is permitted: K(Lunatic). [Y1, Y2, H2]
4. `lun` is created semi-bound to `mar`, a phantom, not lapsing. [Y1, step 3]
5. `Instantiated(lun,t0)` and `Presents(lun,t0)`. [A2 semi, step 1; A4, H1; A6]
6. `onInstantiation(lun)` runs, although `lun` is not functional. [E2, P1, step 5]
7. Its protocol selects a character with K'; Imp is permitted. `im2` is created semi-bound to `lun`, a phantom. [Y1, A6a, H2, H3]
8. `Presents(im2,t0)`. [A2 semi, step 5; A4; A6]
9. `¬Functional(lun,t)` and `¬Functional(im2,t)` at every tick. [A6, phantom]
10. `shown(Mar,t0) = Imp`: the chain `mar`, `lun` ends in the selection Imp. [Y3, steps 4, 7; L17]
11. `Tell(Mar, "you are the Imp")` is the telling of `lun`'s protocol; `mar`'s own telling, "you are the Lunatic", is replaced by it. [Y1 applied twice; L16]
12. `character(Mar)` and `alignment(Mar)` are as in H1. [Y4]
13. K(Imp) is false and is not required. [Y2]
14. The Lunatic's telling of the Demon (who the Lunatic is, whom they choose) is addressed to Dem, a player other than `lun`'s holder, so it is an effect, and `lun` is never functional: it does not happen. [P7, P3, L18, step 9]
15. The Marionette's telling of the Demon, "this player is the Marionette", is `mar`'s own and `mar` is functional, so it happens and is true. [P1, P4, step 1]
16. Each night `im2` presents, so Mar is woken and asked for a player in the Imp's form; no death follows. [L5a, P3, step 9] ∎

**Remark.** If Mar is later droisoned, nothing Mar is shown changes: the phantoms were never functional, and they are semi-bound, so they neither lapse nor are suspended away. If Mar's character is changed, `mar` is replaced, `lun` and `im2` are gone (L7), and Mar is told the new character (N4).
