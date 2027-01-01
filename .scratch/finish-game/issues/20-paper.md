# 20: Cut paper: cards, fusions, sounds, motion and board

The owner: "Clay is best, then paper, then stained glass, so we'll keep all three and have the option to switch between. Joker should now be themed to match."

- [x] All 52 cards, the Joker and the back in layered cut paper. Each monster sits on the same number as in clay, with the same face.
- [x] The monsters are drawn once (`tools/cards/hearts.js` and the other suits) and each look brings its own pen (`clay-pen.js`, `paper-pen.js`), so a fusion can't work in one look and not in another.
- [x] All 576 fusions, each looked at: both monsters can be recognized.
- [x] Its own sounds: rustle, snap, tear and thump.
- [x] Its own motion: cards flutter in and settle, and a beaten monster is torn in two.
- [x] Its own board, buttons, panels and letters (`css/look-paper.css`, the ground in `js/look-paper.js`).
- [x] No picture is over 40 KB, and a phone only loads the cards it may need.

Tests: `tests/art.test.js`, `tests/field.test.js`, `tests/sound.test.js` and `tests/timing.test.js`, for every look there is.

Status: waiting for the owner to play it
