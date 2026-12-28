# Proposition 30: A tripled vote and a negative one

[Theory](../../theory.md) · [Library](../../library.md) · [All propositions](../README.md)

## Scenario

Seven players are alive. Last night the Bureaucrat chose Ann and the Thief chose Bo. Today a nomination gets three votes: Ann, Bo and Cy, all alive.

## Questions

1. Is the nominee on the block?
2. What if the Bureaucrat was poisoned at the time the votes were counted?

## Candidate answers

- **No: three votes, four needed.**
- **No: 3 + 1 − 1 = 3.** *(Proved.)*
- **Yes: Ann's vote is three.** 3 + 1 + 1 = 5.
- **Bureaucrat poisoned: the tally is 1.** *(Proved.)*

## Formal statement

**Fields**

| Name | What | Source | Expiry |
|---|---|---|---|
| `b` | `voteWeight(Ann, 3)` | `bur` (Bureaucrat) | next dusk |
| `h` | `voteWeight(Bo, −1)` | `thi` (Thief) | next dusk |

**Hypotheses**

- H1. Seven players' lives register as alive when the nomination n closes at `t1`; no other nomination has closed today.
- H2. `Voted(Ann, n)`, `Voted(Bo, n)`, `Voted(Cy, n)`, and no others.
- H3a. `bur` and `thi` are functional at `t1`. H3b (the variant). `thi` is functional and a droison field with a functional source lies on the Bureaucrat at `t1`.

**Claim.** `threshold(t1) = 4`. Under H3a `tally(n) = 3`; under H3b `tally(n) = 1`. In both, n is not `onBlock`.

## State at each tick

H3a, both working:

![a t1](../img/30-a-t1.svg)

H3b, the Bureaucrat poisoned:

![b t1](../img/30-b-t1.svg)

## Proof

1. `threshold(t1)` is half of seven, rounded up: 4. [D3c, H1]
2. Under H3a both fields are in force. `weight(Ann, n) = 3`, `weight(Bo, n) = −1`, `weight(Cy, n) = 1`. [A9; D3a]
3. `tally(n) = 3 − 1 + 1 = 3 < 4`. [D3, H2]
4. Under H3b, `b` is out of the active set and `h` is in it: the weights are 1, −1 and 1, and `tally(n) = 1`. [A9; D3a]
5. In neither case does n reach the threshold, so it is not on the block. [D3c] ∎
