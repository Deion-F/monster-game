# 13: A board that fits the monsters

Asked for in the owner's words: "Also redesign the board, text etc to match this new colorful theming of the monsters. Make sure it doesn't clash or pull attention away from them. Even better would be if your side of the board changed based on what monsters you have in your side, as if they're influencing the field itself."

- Every screen shares one look: grounds in shades of the monsters' own ink outline, cream text like their teeth, heavy outlines on buttons and frames, and a card back that grins. Yellow is still you; the bot is a violet that no suit uses.
- `js/field.js` draws the ground on each side from the monsters on it. A lone monster holds the whole side, two or three share it, stronger ones grow taller land, a fusion mixes both its suits, and a monster that leaves takes its land with it. Empty sides are bare rock.
- It changes only when the monsters do, by fading and stretching a still picture, so nothing moves while you think. With reduced motion on, it only fades.
- `tests/field.test.js` checks who holds which ground, that no color of a land comes near the brightness of that suit's monsters, and that text can be read on every surface.
- The rules page says the ground is only for looks.

All 89 tests pass, screen tests included. Looked over as still pictures of 20 screens at phone, desktop and tablet size, drawn outside a browser. Motion and exact spacing have not been seen in a real browser.

Status: pushed on the owner's yes (December 31) and played on the live site at phone and desktop size
