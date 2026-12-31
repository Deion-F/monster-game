# Balance findings

The bot against itself: 20,000 games at Medium (`node tools/balance.js 20000 --seed=11`) and 4,000 at Hard (`node tools/balance.js 4000 --level=hard`). ± is the 95% margin. People may play differently.

1. Turn order is close to even at Medium: going first wins 51.6% (±0.7), and 52.0% in a separate run of 20,000. At Hard it is 47.2% (±1.6), so going second may be a little better there.
2. No playable card runs away with the game. Best in the opening hand: Queen, 55.1% (±0.8). Worst besides the Joker: 2, 46.4% (±0.9).
3. The bot played its Joker too late when this was measured. A side dealt one wins 35.9% (±1.1). A Joker kept in hand blocks the 5-card draw for an empty hand. In scratch copies that play it more readily (JOKER_MARGIN in js/constants.js), the same deal won 44.1% at 0 and 49.2% at -15 (5,000 games each, ±2.3). At -15 Medium's wins over the casual stand-in went from 78.8% to 82.2% (3,000 games each). So the card looks fair and the bot misjudges it. Medium now plays at -15 (`jokerMargin` in BOT_LEVELS), as the owner chose on Dec 31, 2026. Easy and Hard keep 5. The 82.2% comes from the scratch copy: the shipped change has not been tested or measured, and the other figures on this page are from before it.
4. Emptying your hand looks strong: a side that gets at least one 5-card draw wins 58.9% (±0.5). This is not proof, since longer games give more chances for it.
5. Traps are all useful: 67% to 75% of those set get used at Medium.
6. Every Medium game finished. At Hard 40 of 4,000 (1%) were not finished in 200 turns.
