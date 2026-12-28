---
id: undertaker
name: Undertaker
type: townsfolk
ability: "Each night except the first, if a player died by execution today, you are told the character they register as. If several did, the Storyteller chooses one of them. If none did, you are told nothing."
flags: []
outside: [death, travellers, registration, night-order, storyteller]
---

# Undertaker

## Official ability

> Each night*, you learn which character died by execution today.

## Formal ability

> Each night except the first, if a player died by execution today, you are told the character they register as. If several did, the Storyteller chooses one of them. If none did, you are told nothing.

- **"Each night except the first"**: the asterisk, written out.
- **"if a player died by execution today"**: the execution must have killed; an execution without a death, an exile, or another death by day gives nothing.
- **"the character they register as"**: the telling reads registration, so a Spy may be shown as a good character.
- **"the Storyteller chooses one of them"**: the almanac's rule for more than one execution in a day.

## Instance

- Flags: none.
- Creates nothing. It reads the day's record of deaths by execution.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `nightAfterFirst` | If a player died by execution today: `Wake`; `Tell` a character. If none did: no wake, or `Wake` and nothing shown (the Storyteller's choice). | None. Truth (P4): the character is one that a player who died by execution today registers as. |

## Experiential

Each night except the first after a day on which a player died by execution: woken, shown one character token from the script. After a day with no such death: not woken, or woken and shown nothing. Whether a player died by execution today is public, so the wake pattern reads no hidden state. A droisoned Undertaker is woken on the same nights and shown a character that need not be the right one (P4).

## Almanac

1. Only a death by execution counts. A death by day from an ability, or an exile, does not. [outside: death, travellers]
2. The Undertaker is not called on the first night. [outside: night-order]
3. If nobody died by execution today, the Undertaker learns nothing: the Storyteller does not wake them, or wakes them and shows no token. [experiential; outside: storyteller]
4. If the Drunk is executed, the Undertaker is told Drunk, the character on the player's token, not the character that player believes they are. [theory 2.1]
5. If more than one player died by execution today, the Storyteller chooses which one's character to tell. [E6; outside: storyteller]
6. If the execution did not kill, the Undertaker learns nothing. [outside: death]
7. An executed Spy may be told as a good character it registers as. [outside: registration]

## Outside the theory

- **death**: execution as a cause of death, and executions that do not kill.
- **travellers**: exile is not execution.
- **registration**: the executed player registering as another character.
- **night-order**: not called on the first night.
- **storyteller**: which executed player; whether to wake with nothing to show.
