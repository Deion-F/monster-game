# 02: Medium and Hard, with a level picker

- Medium is the bot as it was, same settings and same moves.
- Hard makes no slips and looks ahead from 200 plans instead of 24. On its own that stalled: against the expert, 66 of 400 games were still going at turn 200. So after 6 of its turns with no damage to anyone it accepts slightly worse attacks, 2 more health points a turn.
- Pick the level on the start screen; the board shows it under the bot's name.
- The simulator takes `--level`.

Measured, 400 games each, seed 7:

| Bot | vs casual player | vs Medium | vs expert | Unfinished |
|---|---|---|---|---|
| Medium | 78.5 to 80.5% | about 50% | 41 to 46% | 0 to a few |
| Hard | 86.5% | 61% | 53% | 0, 0, 2 |

Check: with `--level=medium` the traces of 60 casual and 40 expert games are identical to those before this change.

Status: done
