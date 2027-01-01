# 17: Cards and hits sound when they land

The owner: "the initial hand being dealt all at once but the sound is cards being dealt one at a time".

The opening hand came in within 0.6 seconds under a three second shuffle, with one card sound for all of them. An attack played its hit only after the attacker had gone home again, and the damage came after the shake.

- [x] Each dealt card sets off 0.13 seconds after the one before and has its own sound as it lands. The card drawn for the first turn waits for the opening hand.
- [x] No shuffle over a deal. The deck being rebuilt keeps its shuffle, cut to under a second.
- [x] A card put on the board sounds as it lands.
- [x] Hit sound, shake and damage come when the attacker touches its target.
- [x] Traps are answered before the attacker moves, so a hit that shows is a hit that counts. An Ace stops the attacker where it stands. After a Jack the one strike goes to the new target. The rules are the same.
- [x] An attacker that is destroyed breaks at its target, not back in its slot.

4 new tests (`tests/timing.test.js`). The random phone matches play 8 games instead of 5: the sounds draw from the same random numbers, so the same five games no longer happened to offer a trap.

Not heard or seen on a real phone yet.

Status: waiting for the owner's yes to push
