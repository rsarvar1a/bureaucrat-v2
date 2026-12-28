---
id: scarletwoman
name: Scarlet Woman
type: minion
ability: "When the Demon dies, if 5 or more players were alive just before, not counting Travellers, you become that Demon permanently."
flags: []
outside: [travellers, win, night-order, other, jinx]
trigger: "a Demon's death, with five or more players alive"
sheet: reminder
---

# Scarlet Woman

## Official ability

> If there are 5 or more players alive & the Demon dies, you become the Demon. (Travellers don't count.)

## Formal ability

> When the Demon dies, if 5 or more players were alive just before, not counting Travellers, you become that Demon permanently.

- **"were alive just before"**: the count is taken before the death, the dying Demon included.
- **"become that Demon permanently"**: a character change (E5) to the character of the Demon that died.

## Instance

- Flags: none.
- On the Demon d dying with 5 or more non-Traveller players alive at the tick before: `Change(holder(x), character(d))`.

## Occasions

| Occasion | Protocol | Effect |
|---|---|---|
| on `Die(d)` for the Demon d | None at the time. That night: `Wake`; `Tell` "you are" and the Demon. | `Change(holder(x), character(d))`. |

## Experiential

Nothing until it happens. On the night after the Demon died: woken and shown one Demon on the script. The almanac does not say what a droisoned Scarlet Woman is shown; by P3 they do not change.

## Almanac

1. The count is of players alive just before the Demon dies: five or more then, so four or more after. [P2]
2. The change is immediate and the game goes on as if nothing had happened. [E5; outside: win]
3. Travellers are not counted. [outside: travellers]
4. With fewer than five alive when the Demon is executed, the game ends and good wins. [outside: win]
5. If the Imp kills themself at night with five or more alive, the Scarlet Woman must be the Minion who becomes the Imp. [outside: other]
6. A Scarlet Woman who has become the Demon is that Demon in every way: a fresh instance of its ability, its nightly attack, its registration, and good wins if they are executed. [E5, theory 2.1; outside: win]
7. They become the same Demon as the one that died. [definition of the effect]
8. That night they are woken and shown that they are the Demon. [outside: night-order]

## Outside the theory

- **travellers**: not counting them.
- **win**: the game not ending when the Demon dies; ending when it does.
- **night-order**: being told at night of a change made by day.
- **other**: precedence between two abilities that fire on the same death: the Scarlet Woman's change fixes the Imp's choice of Minion.
- **jinx**: the rules between this character and the ones listed below.

## Jinxes

- Al-Hadikhia: If there would be two Demons, one of which was the Scarlet Woman, the Scarlet Woman becomes the Scarlet Woman again. [outside: jinx]
- Fang Gu: If there would be two Demons, one of which was the Scarlet Woman, the Scarlet Woman remains the Scarlet Woman. [outside: jinx]
- Lil' Monsta: If Lil' Monsta dies with 5 or more players alive, the Scarlet Woman babysits Lil' Monsta for the rest of the game. [outside: jinx]
- Plague Doctor: If the Storyteller would gain the Scarlet Woman ability, a Minion gains it, and learns this. [outside: jinx]
