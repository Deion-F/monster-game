# Monster Card Battle Game

A strategic web-based card battle game using a standard 52-card deck plus Jokers.

## About the Game

Monster Card Battle is a 2-player strategic card game where each player tries to defeat their opponent by reducing their health to zero. The game uses regular playing cards in unique ways:

- **Normal Monsters (2-7)**: Played directly to the field
- **Big Monsters (8-10)**: Require sacrifices to summon
- **Traps (A, J, Q, K)**: Special effects that respond to attacks
- **Joker**: Resets the entire game board

## Game Features

- Responsive design for both desktop and mobile play
- The board fills the screen: each player's hand fans out from a corner, with large health crests in the opposite corners
- Three themes, clay, cut paper and stained glass, each with its own cards, board, sounds and motion. Pick one on the start screen or in the menu, also in the middle of a game
- Runs, the main way to play: nine fights with a deck of your own that starts small and weak. Before each fight you pick one of three enemies (18 in six themes, each with a strength and a weakness to discover), seeing its cards, its trinkets and its rewards. Win cards and trinkets (26 small buffs that are always on and add up to a build). Three losses end the run; it is saved between fights
- God mode, in a run or a practice match: tells what an enemy is good and bad at and lets you look at the bot's hand and set traps. Nothing played with it counts
- Practice match: the classic match with one shared deck against any bot level, or any kind of enemy at any strength with a deck of your choice
- Start screen with the player's progress: favorite card (the monster they play most), furthest fight of a run, wins, matches, best streak and the Monster Book
- Monster Book: all 576 fusions, a page for each monster that can lead one. Fusions you made have a gold edge, ones the bot made are seen, the rest are dark
- Recap after each match: its new fusions, the record on that level and the page that is nearest to being finished
- Progress is saved in the browser, on that device only
- Deck, discard and Jokers-played piles shown as card stacks; click the deck or discard pile to see its cards grouped by suit
- Hover a hand card to zoom it; pause over a board card to see it larger
- Animated attacks, trap reveals, redirects, cancels and damage, with a banner naming each action
- Battle log in a drawer (log button), with this turn first and earlier turns collapsed
- Turn-based gameplay with clear phase indicators
- A bot that plans a few turns ahead: for each way to use its Setup phase it plays out its attacks, your likely reply and its next turn, weighs the risk from your face-down traps by counting unseen cards, and now and then misjudges a close call
- Bot levels on the start screen: Medium is the bot described above, and plays its Joker sooner than the other two; Easy only thinks about the current turn, misjudges often and forgets traps; Hard weighs every plan, never slips, and forces the fight when a match goes quiet
- Pass & Play: two people share one device. A coin flip decides who starts, and a cover screen hides the board each time it changes hands: at the end of a turn, when an armed trap could answer an attack, and when the attacker gets it back
- Tabletop: a tablet lies flat between two people and each side faces its owner. The board turns to whoever has to act, and hands and set traps stay face down until their owner looks (tap Show hand, or hold it for a quick look)
- Phone layout: the whole duel on one screen held upright, with traps and sacrifices picked in a sheet at the bottom. The first tap on a target shows the damage and the second attacks
- Comprehensive tutorial system
- Strategic mechanics including fusions, traps, and sacrifices

## How to Play

1. Open `index.html` in a web browser
2. Press Start a run, or pick Practice match or Two players (Pass & Play or Tabletop)
3. Follow the on-screen tutorial or jump right into gameplay
4. Take turns drawing cards, summoning monsters, setting traps, and attacking your opponent
5. Reduce your opponent's health to zero to win!

## Controls

- Click on cards in hand to select them for play
- Click on open monster/trap zones to play selected cards
- In the Battle phase, click one of your monsters, hover an opponent's monster to see the damage, and click it to attack. With no monsters in the way, click the opponent's side to attack directly. Esc cancels
- Use the End phase button or press Space to advance through turn phases
- The menu button holds the Monster Book, Theme, Rules (or press H), New game and Concede
- Choices such as sacrifices, fusions, upkeep, discards and trap responses are made on the board: click the glowing cards, then confirm in the panel in your corner (Esc backs out where allowed)

## Game Rules

### Setup

- Each player starts with 40 health
- Players share a single deck of 54 cards (standard deck + 2 Jokers)
- Initial hand is 5 cards; the first draw brings it to 6

### Card Types

- **Normal Monsters (2-7)**: Played directly with strength equal to card value
- **Big Monsters (8-10)**: Sacrifice monsters (hand or field) totaling ≥ the monster's value; fusions count at full strength and overpaying is allowed
- **Traps (A, J, Q, K)**: Set face-down; armed at the end of the turn they were set. One trap of each type per player per turn
  - **Ace**: End opponent's Battle Phase immediately
  - **Jack**: Redirect an attack to any other monster, including the attacker's own
  - **Queen**: Cancel an opponent's trap as it activates, including their Queen (except Joker)
  - **King**: Halve attacking monster's strength (round up)
- **Joker**: Setup Phase only. Resets the board and both hands, skips your Battle Phase, and is removed from the match

### Turn Structure

1. **Draw Phase**: Draw 1 card (or 5 if hand is empty); discard down to 10
2. **Setup Phase**: Play monsters, set traps, create fusions, play Joker. Undo takes back any card you placed this phase, one at a time, except a Joker
3. **Battle Phase**: Attack with your monsters (the first player can't attack on turn 1)
4. **End Phase**: Pay fusion upkeep; traps set this turn become armed

### Combat

- The weaker monster is destroyed and its controller takes the difference in strength as damage (this can be the attacker)
- Equal strength: both destroyed, no damage
- Direct attacks deal the attacker's full strength
- Traps chain: the player an attack is aimed at answers first, then the players take turns answering each trap until both pass. Any trap goes unless it makes no sense: a King only against an attack aimed at you (Kings stack, halving again), an Ace for the attacker only once their attack has been turned on them, and a Queen cancels the trap just played (including a Queen). One trap of each type per player per turn. No time limit

### Special Mechanics

- **Fusions**: Fuse a monster on your field with a lower one from your hand; strength is the sum. A big monster fused from your hand still needs its sacrifices. A fusion can't be fused again
- **Fusion upkeep**: One monster card per fusion each End Phase; an unpaid fusion breaks apart, leaving its stronger card on the field and discarding the weaker one
- **Deck reshuffle**: When the deck runs out, the discard pile becomes the new deck
- **Draws**: If both players reach 0 health together, the game is a draw

Rules under evaluation are tracked in [BALANCE_NOTES.md](BALANCE_NOTES.md).

## Development

This game is built using:

- HTML5 for structure
- CSS3 for styling and animations
- Vanilla JavaScript for game logic

The code is organized into modular components:

- `index.html`: Main game interface
- `css/styles.css`: Game styling
- `js/constants.js`: Game constants and enums
- `js/utils.js`: Utility functions
- `js/looks.js`, and a `js/look-*.js` and `css/look-*.css` for each of clay, cut paper and stained glass: how the game looks, sounds and moves. Everything a look brings is in its own files, and its pictures and sounds in `assets/looks/`
- `js/theme.js`: the Theme option
- `js/art.js`: finds the picture of a card in the look that is on, and fetches the ones that may turn up soon. Each suit has its own family of nine monsters that grow meaner with their number, and every pair of monsters that can fuse has a picture that shows both
- `js/progress.js`: what the game remembers on a device: fusions found, the record on each level, monsters played and the last setup, kept under `progress` in the browser's storage. Without storage it lasts until the page closes
- `js/home.js`, `js/recap.js` and `js/book.js`, with `css/progress.css`: the start screen, the recap after a match and the Monster Book
- `tools/cards/make.js`: paints those pictures (`tools/cards/`)
- `js/card.js`: Card class implementation
- `js/deck.js`: Deck and discard pile management
- `js/player.js`: Player state and actions
- `js/board.js`: Game board and attack resolution
- `js/ui.js`: User interface management
- `js/fx.js`: Visual effects (banners, attack arrows, card animations)
- `js/field.js`: The ground on each side of the board, which takes after the monsters standing on it: hearts burn, diamonds bring stone and crystal, clubs grow wild, spades flood. Only a picture, it changes no rule
- `assets/cards/`: The original Ace of Spades illustration. The game no longer shows it
- `js/bot.js`: AI opponent logic (tuning in `BOT_SETTINGS` and `BOT_LEVELS`, `js/constants.js`)
- `tools/simulate.js`: plays the bot against simulated opponents in Node to measure its win rate (`node tools/simulate.js 500 --level=easy|medium|hard --opponent=casual|expert`)
- `tools/balance.js`: the balance lab. The bot plays itself thousands of times to show which cards, or which side, win too often (`node tools/balance.js 20000 --level=medium|hard`)
- `js/game.js`: Main game controller
- `tests/`: the rules above as automated tests, run on the real game code with nothing to install (`node --test`, Node 22 or later). Run them before every commit. The screen tests also need jsdom (`npm install --no-save jsdom`) and are skipped without it
- `js/tutorial.js`: Tutorial system
- `js/main.js`: Game initialization and event handlers