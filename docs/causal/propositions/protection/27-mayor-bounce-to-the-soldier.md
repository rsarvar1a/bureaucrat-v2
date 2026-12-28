# Proposition 27: The Imp attacks the Mayor, and the kill goes to the Soldier

[Theory](../../theory.md) · [Library](../../library.md) · [All propositions](../README.md)

## Scenario

At night the Imp chooses the Mayor. The Storyteller uses the Mayor's ability to have another player die instead, and picks the Soldier. Everyone is sober.

## Questions

1. Who dies?
2. Has the Imp "killed" anyone, for the Sage, the Grandmother or anything else that asks?

## Candidate answers

- **The Soldier dies.** The Mayor's ability made it happen, not the Demon.
- **Nobody dies.** The redirected kill is still the Imp's, and the Soldier is safe from the Demon. *(Proved.)*
- **The Mayor dies after all.** The bounce failed, so it returns.

## Formal statement

**Instances and fields**

| Name | What | Holder | Source |
|---|---|---|---|
| `imp` | Imp | Imp | token |
| `may` | Mayor | May | token |
| `sol` | Soldier | Sol | token |
| `f` | `protected(Sol, {a Demon's ability})` | | `sol` |

**Hypotheses**

- H1. All three are alive and functional; no droison field is live; `f` is in force.
- H2. At `t1`, in the Imp's entry, the functional Imp chooses May: `Kill(May, imp, t1)`. No protection lies on May.
- H3. The Storyteller chooses that the Mayor's ability replaces the kill, with Sol.

**Claim.** No player dies at `t1`. `Survived(Sol, imp)` is recorded. No occasion that names a death opens.

## State at each tick

![t0](../img/27-t0.svg)

![t1](../img/27-t1.svg)

## Proof

1. The kill of May is not stopped. [K2, K3, H2]
2. The Mayor's occasion on it opens, judged at `t1 − 1`: functional. It replaces the kill by `Kill(Sol, imp)`. [K4, P10, H1, H3]
3. That kill has the same cause, an instance of a Demon's ability, and `f` is in force on Sol: it ends in `Survived`. [L31, K2, H1]
4. The Mayor's occasion does not open again for the kill it produced, and the original kill has been replaced: May does not die. [K4]
5. No `Die` happened, so nothing that names a death opens, and "the Demon killed" is true of nobody tonight. [L32] ∎
