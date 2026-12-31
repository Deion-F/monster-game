# 12: A custom set of cards

Asked for in the owner's words: "create a sleek, playful set of custom cards to use for the game. The monsters should have the theme of higher number looks stronger and every fusion should have a unique design based on the cards used to fuse it. Each trap card should be themed based on what it does and the joker should have a cool theme band around chaos."

Then, after the first version: "Great start, love the style. Make the base monster and all stronger versions different for each suit instead of just a different color."

- 36 different monsters, a family for each suit: fire and horns (hearts), stone and crystal (diamonds), the wild garden (clubs), the deep sea (spades). Fusions take their parts from the exact two creatures.
- On the owner's note that the clubs' arms were oddly placed and could look like a mustache, arms now join at the side of the body, clear of the mouth (the clubs, and four others that came close).
- `js/art.js` draws all 53 faces and all 576 fusions in code. No image files, about 26 KB compressed.
- Every place that shows a card uses the pictures: hand, field, trap slots, dialogs, piles, the sacrifice tray and banners.
- The Ace of Spades illustration stays in `assets/cards/` but isn't shown.

Not seen in a real browser yet: the cards inside the game, until they are on the site.

Status: done
