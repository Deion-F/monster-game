# 16: Less for a phone to paint

The owner's friend saw the screen flash to black every few seconds while playing on a phone. The phone and the browser are not known, and the flash was not seen in a phone-sized window on the live site. So the cause below comes from reading the code and counting, not from seeing it.

Every move, phase and attack took all cards off the board and put new ones in, and rebuilt the piles. With the pictures of 12 and the scenery of 13 that means drawing a lot of detail again each time. An attack also added an arrow as large as the whole screen, and the ring around a target painted its card on every frame. A phone that runs short of graphics memory shows black while it catches up.

- A card or a pile on the board stays the same element until its face changes (`UI.showInSpace`, `UI.fillPile`).
- An arrow is only as large as it has to be (`Fx._frame`).
- A side with one land has no mask in its picture. Only sides where two lands meet need one.
- On phones the ground has a layer of its own, so a change to a card does not paint the scenery under it.
- The ring around a target changes color in five steps each way instead of on every frame.

In the same match played at random, 99 updates put 26 cards on the board instead of 271, and 215 pieces in the piles instead of 898. The pictures look the same.

If the flash is still there on that phone, the next things to find out are the phone, the browser, and whether it also happens with "reduce motion" on.

All 94 tests pass, 5 of them new. Not seen on a real phone yet.

Status: waiting for the owner's yes to push
