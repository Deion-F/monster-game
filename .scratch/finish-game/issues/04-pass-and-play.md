# 04: Pass & Play

- Start screen: Vs Bot, Pass & Play, and Online marked "Later". Two names for two people; bot level and god mode only against the bot. House rules left out (decision 3C).
- A coin flip decides who starts each two-person game (decision 5A). Against the bot, the person still starts.
- Cover screens: coin flip, end of turn (with what the last player did), an attack or a trap that an armed trap might answer, and the pass back.
- The person holding the device is always `game.player`; `Game.setViewer` swaps the two and `UI.viewerChanged` redraws.

Tests: tests/two-players.test.js, including 12 whole matches played by pressing what is on screen.
Not seen in a real browser yet: how the covers look, and the press-and-hold on a real phone.

Status: done
