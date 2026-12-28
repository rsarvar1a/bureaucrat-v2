---
id: fool
name: Fool
type: townsfolk
ability: "The 1st time you would die, you do not die, and this ability is then used up. You are not told."
flags: []
outside: [protection, death, public, other]
---

# Fool

## Official ability

> The 1st time you die, you don't.

## Formal ability

> The 1st time you would die, you do not die, and this ability is then used up. You are not told.

- **"would die"**: the occasion is a death that nothing else has prevented.
- **"this ability is then used up"**: the end of the effect: it happens once.
- **"You are not told"**: there is no protocol.

## Instance

- Flags: none. There is no choice, so `spent` does not apply; one occasion that is `Met` once does the work.
- Creates nothing. Cancels one `Die(holder(x))`.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| `onDeath` (the first time the holder would die, after every other protection) | None. | The death does not happen. |

## Experiential

Never woken; nothing is asked or told, working or not. A droisoned Fool learns of it only by dying.

## Almanac

1. The first time the Fool would die, from any cause, they stay alive. [outside: protection]
2. The Fool is not told that the ability saved them. [definition of the protocol]
3. If another ability prevents the death, the Fool's occasion does not come up and the ability is not used. [outside: protection]
4. A droisoned Fool dies. [P3]
5. A Fool who is executed and saved is declared executed and stays alive, with no reason given. [outside: public]
6. After the occasion has run the ability does nothing: the next death happens. [P1, E1]
7. A Fool attacked by the Demon and saved means nobody dies that night. [outside: death]
8. Two kills that arrive together are two: the ability prevents one, and the Fool dies of the other (a Fool under two Witches' curses dies on nominating). [K1, K4, L42; Proposition 44]

## Outside the theory

- **protection**: cancelling a death, and the order among several things that would.
- **death**: "would die".
- **public**: what the town is told of an execution that does not kill.
- **other**: an effect that happens once with no choice: `spent` is defined for choices only.
