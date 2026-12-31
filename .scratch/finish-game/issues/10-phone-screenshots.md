# 10: Fixes from screenshots of a real Android phone

Six screenshots of one duel against the bot, played on the version before ticket 09:

- Colors: the browser's forced dark mode turned the white cards black and dulled the yellow. The page now declares `color-scheme: only dark`. Chrome's guide gives `only` as the way out of its Auto Dark Theme.
- Fusing: the panel covered your traps, name and health, and cut off the FUSE tag. Now one short line where the hint is, and the buttons in the thumb row. Same for upkeep, the hand limit, the Joker and the Jack's target.
- Attack preview: covered your traps. Now over the hint.
- The bot's attack: the banner covered the card under attack, and the arrow lay over the moving card. The banner is over the hint, and the arrow fades as the card moves.
- Aces: three of them borrow the Ace of Spades artwork, so they showed its painted spade. Each now shows its own rank and suit in the corners. The borrowing ends by itself once CARD_ART points at `ace-of-hearts.webp` and so on.
- After the duel, the top line still named someone's turn. It says "Duel over".
- The bot's empty hand was a bare 0. It has an empty card outline beside it.
- Trap sheet alignment and words spilling off the discard pile: already fixed by ticket 09.

Seen on the live site at phone size: all of it, in a game played to a win.
Can't be reproduced outside an Android phone: the forced dark mode.
Still to come from the owner: artwork for the Aces of hearts, diamonds and clubs.

Tests: tests/phone.test.js

Status: done
