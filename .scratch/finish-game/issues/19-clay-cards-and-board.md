# 19: Clay's cards, fusions and board

The owner, on the clay cards: "Everything looks good for now". On what comes next: "Making sure that fusion will still work as well". And earlier: big monsters "should be intimidating".

- [x] All 52 cards, the Joker and the back in clay, painted ahead by `tools/cards/make.js`. The corners are part of the picture.
- [x] All 576 fusions the rules allow have a picture of their own: the stronger monster's body, mouth and place, the weaker one's eyes, crown and limbs, both colors.
- [x] The strong ones get meaner with their number, alone and fused.
- [x] A phone only loads the cards in the two hands and the next six in the deck. Choosing what to fuse loads the fusions it could become. Until a fusion's picture is there, its stronger monster shows.
- [x] No picture is over 40 KB.
- [x] The board, ground, buttons, panels and letters are clay too (`css/look-clay.css`, the ground in `js/look-clay.js`), with no blur or moving light for a phone to repaint.
- [x] Everything a look brings lives in its own files, ready for paper and stained glass.

Tests: `tests/art.test.js` and `tests/field.test.js`, for every look there is.

Status: waiting for the owner to play it
