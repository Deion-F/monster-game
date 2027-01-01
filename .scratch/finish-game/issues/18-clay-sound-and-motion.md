# 18: Clay's sounds and motion

The owner: "I want the sounds to be sleek, satisfying and have a feeling a texture that matches the game", motion "satisfying but clear to understand and smooth running especially on mobile", and about the samples: "Clay sounded good".

- [x] A look brings its own sounds and motion (`js/looks.js`, `js/look-clay.js`). Clay is the first.
- [x] 24 clay sounds made from scratch (`tools/sounds/make.py`), no licence to track. The deep ones carry a quieter copy an octave up, for phone speakers.
- [x] Sounds go through the browser's audio clock: each starts so that its moment, like two lumps meeting, comes when it does on screen.
- [x] Dealt cards climb a scale. A strong monster sounds deeper, lands harder and pushes further than a weak one.
- [x] Cards fly from the deck to the hand and from the hand to the board, and squash where they land.
- [x] Two monsters are pulled out, pressed together and spring back as one.
- [x] Motion only moves, sizes and fades, so a phone never repaints for it. No shake of the whole board, for the same reason.
- [x] The old borrowed sounds are gone.

Tests: `tests/sound.test.js`, and two more in `tests/timing.test.js`. "A sound that is off stays off" moved there, and now listens to the audio clock instead of audio elements.

Not heard by anyone in the game yet, not tried on a phone.

Status: waiting for the owner to play it
