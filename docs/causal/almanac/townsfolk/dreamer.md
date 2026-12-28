---
id: dreamer
name: Dreamer
type: townsfolk
ability: "Each night, choose a player other than yourself who is not a Traveller: you are told 1 good character and 1 evil character, exactly 1 of which is theirs."
flags: []
outside: [travellers, storyteller, false-info]
---

# Dreamer

## Official ability

> Each night, choose a player (not yourself or Travellers): you learn 1 good & 1 evil character, 1 of which is correct.

## Formal ability

> Each night, choose a player other than yourself who is not a Traveller: you are told 1 good character and 1 evil character, exactly 1 of which is theirs.

- **"other than yourself who is not a Traveller"**: "(not yourself or Travellers)".
- **"1 good character and 1 evil character"**: a Townsfolk or Outsider, and a Minion or Demon; this is the domain (theory 9.2).
- **"exactly 1 of which is theirs"**: "1 of which is correct": the other is not.

## Instance

- Flags: none.
- Creates nothing.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `night` | `Wake`; `Ask` a player other than the holder and not a Traveller; `Choose` p; `Tell` a good character g and an evil character c. | None. Truth (P4): `registersAs(p, g)` or `registersAs(p, c)`. |

## Experiential

Each night: woken, asked for a player, answers any player other than themself who is not a Traveller, shown one Townsfolk or Outsider and one Minion or Demon on the script.

## Almanac

1. One of the two characters is the chosen player's and the other is not. [P4]
2. If the chosen player is a Townsfolk or Outsider, the false character is any Minion or Demon; if a Minion or Demon, any Townsfolk or Outsider. [P4]
3. The Dreamer may not choose themself or a Traveller: neither is a well-formed answer. [P1; outside: travellers]
4. A Philosopher who has gained another ability is told of as the Philosopher. [theory 2.1]
5. Which false character is shown is the Storyteller's choice; it may be the character an evil player is bluffing. [E6; outside: storyteller]
6. With a Vortox in play both characters must be false: a Vortox may be shown as the Oracle or the No Dashii. [outside: false-info]

## Outside the theory

- **travellers**: Travellers excluded from the ask.
- **storyteller**: which false character.
- **false-info**: the Vortox making both characters false.
