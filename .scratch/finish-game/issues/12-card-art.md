# 12: A custom set of cards

Asked for in the owner's words: "create a sleek, playful set of custom cards to use for the game. The monsters should have the theme of higher number looks stronger and every fusion should have a unique design based on the cards used to fuse it. Each trap card should be themed based on what it does and the joker should have a cool theme band around chaos."

Then, after the first version: "Great start, love the style. Make the base monster and all stronger versions different for each suit instead of just a different color."

- 36 different monsters, a family for each suit: fire and horns (hearts), stone and crystal (diamonds), the wild garden (clubs), the deep sea (spades). Fusions take their parts from the exact two creatures.
- On the owner's note that the clubs' arms were oddly placed and could look like a mustache, arms now join at the side of the body, clear of the mouth (the clubs, and four others that came close).
- On the owner's note that the traps no longer matched the top monsters ("redo them to match the energy and detail of the top monsters"), all 16 traps are new: a hand that slams a stop sign, a trickster using another monster as a shield, a queen cutting a trap in two, a king halving a monster, each built from its suit's family. Then, on the owner's notes: wide clenched grins with sharp, uneven teeth and hard brows instead of smiles, a new idea for the Jack (it was a serpent, "lanky"), fists that clearly hold the Queen's and King's swords, and a split monster that is not happy about it. Monsters and Joker unchanged.
- `js/art.js` draws all 53 faces and all 576 fusions in code. No image files, about 31 KB compressed.
- Every place that shows a card uses the pictures: hand, field, trap slots, dialogs, piles, the sacrifice tray and banners.
- The Ace of Spades illustration stays in `assets/cards/` but isn't shown.

All 83 tests pass, screen tests included (jsdom 31).

Played on the live site on Dec 31 at 1440x900 and 500x990. Two small fixes came out of it:

- On phones the strength circle covered the edge of the smallest monsters' faces (3 of clubs, 3 of diamonds). It is a little smaller and sits in the corner.
- A zoomed Ace's name covered its grin. A trap's name is now one slim line at the foot of the card.

Not seen live: a King halving a monster, and a Joker being played.

Status: done
