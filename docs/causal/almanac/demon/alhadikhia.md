---
id: alhadikhia
name: Al-Hadikhia
type: demon
ability: "Each night except the first, you may choose 3 players. In the order chosen, each is named to all players, then chooses in secret to live or die: one who chooses live becomes alive, one who chooses die dies. Then, if all 3 are alive, all 3 die."
flags: [public]
outside: [public, death, protection, other]
---

# Al-Hadikhia

## Official ability

> Each night*, you may choose 3 players (all players learn who): each silently chooses to live or die, but if all live, all die.

## Formal ability

> Each night except the first, you may choose 3 players. In the order chosen, each is named to all players, then chooses in secret to live or die: one who chooses live becomes alive, one who chooses die dies. Then, if all 3 are alive, all 3 die.

- **"In the order chosen, each is named to all players, then chooses"**: each chosen player answers before the next is named.
- **"chooses in secret"**: "silently"; nobody else is told the answer at night.
- **"one who chooses live becomes alive"**: a dead player who chooses to live is revived (E4).
- **"Then, if all 3 are alive"**: judged on who is alive after the three answers, not on what was answered.

## Instance

- Flags: `public`.
- On the choice of p1, p2, p3, for each in order: `Tell(all, pi)`; pi answers; live: `Revive(pi)` if dead; die: `Die(pi)`.
- Then, if `alive(p1) ∧ alive(p2) ∧ alive(p3)`: `Die` each.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `nightAfterFirst` | `Wake`; `Ask` no-one or three players; `Choose`. If three, for i = 1, 2, 3: `Tell(every player, "the Al-Hadikhia has chosen pi")`; `Wake(pi)`; `Ask(pi, "do you choose to live?")`; `Choose(pi, yes or no)`. | After each answer: yes and dead, `Revive(pi)`; no, `Die(pi)`. Then, if all three are alive: `Die(p1)`, `Die(p2)`, `Die(p3)`. |

## Experiential

Each night except the first: woken, asked, answers no-one or three players at the table in order (alive or dead). If three: each in turn is named aloud to every player, woken, asked "do you choose to live?" and answers yes or no. At dawn every player is told which of the three are alive and which dead. By P1 and L5 a droisoned Al-Hadikhia's choice is named and answered in the same way and nobody dies or revives by it; the almanac does not address that case.

## Almanac

1. The Al-Hadikhia may choose three players, or nobody. [P1]
2. Every player is told who was chosen; each chosen player answers before the next is named. [outside: public]
3. All players must be silent from the first naming until the Storyteller says it has ended. [outside: public]
4. If nobody is chosen, nothing is announced and nobody dies to this ability that night. [P1]
5. A chosen player who answers yes lives; one who answers no dies. [outside: death]
6. A dead chosen player who answers yes becomes alive. [E4]
7. If all three are then alive, all three die. [outside: death]
8. A player who answered no and did not die counts as alive for that test: it reads `alive`, not the answers. [outside: protection]
9. A dead player who answers yes counts as alive for it, having been revived first. [E4, E2]
10. At dawn the Storyteller declares which of the three are alive and which dead, changed or not. [outside: public]

## Outside the theory

- **public**: a telling to every player; enforced silence; the dawn declaration.
- **death**: the kills.
- **protection**: a chosen death that does not happen.
- **other**: a protocol that asks players other than the holder.

## Jinxes

- Mastermind: if the Al-Hadikhia dies by execution and the Mastermind is alive, the Al-Hadikhia chooses 3 good players that night: if all 3 choose to live, evil wins; otherwise good wins. [outside: jinx]
- Princess: if the Princess nominated and executed a player on her first day, no one dies to the Al-Hadikhia that night. [outside: jinx]
- Scarlet Woman: if there would be two Demons, one of which was the Scarlet Woman, the Scarlet Woman becomes the Scarlet Woman again. [outside: jinx]
