# 09: Fixes from the check on the live site

Seen in a real browser on the live site, at 1440x900, 1180x820, 500x900 and 500x850:

- Start screen: two white scrollbars side by side, and Start Game below the fold on a short window. Now one thin dark scrollbar, and the buttons stay in view.
- Wide layouts: focusing or clicking a low card could slide the whole board up and hide the top row. The board can no longer scroll.
- Tabletop: the first-turn hint ran over the deck count. Shorter hint, and Show hand sits beside the health ring.
- Phone: a raised card covered its hint and your health. It rises less.
- Phone: card words spilled off the discard pile. Hidden there, as on other small cards.
- Phone trap sheet: "Let it through" was set in from the left. It lines up now.
- Battle log and cover screen: "1 card", not "1 card(s)".

Not seen in a real browser since: these fixes, until they are on the site.
Not checked: a real phone or tablet, and a phone held sideways.

Tests: tests/two-players.test.js

Status: done
