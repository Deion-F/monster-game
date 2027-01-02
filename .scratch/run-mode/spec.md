# Roguelike run: design

Main goal: cool, interesting combos, and enemies with a clear strength and weakness.

## The run
- 9 fights. Each round you pick one of three enemies. You see its cards, its trinkets and its three possible rewards. Its strength and weakness are for the player to discover (Deion, Jan 1); only God mode tells them, and a run that had God mode on once doesn't count.
- Win and you take two of those three rewards: packs of cards or trinkets. Then you may leave up to two cards behind, so the deck stays sharp.
- From fight 3, one of the three enemies is marked Tough: one step stronger, and you take all three rewards.
- You have 3 lives for the run. A loss costs one and you choose again. Health is full at the start of every fight.
- You start with the starter deck and pick one of three trinkets, so a build starts taking shape in fight 1.
- You and each enemy draw from your own deck and discard pile.
- The run is saved between fights.

## Starter deck (19 cards)
2♥ 3♥ 4♥ 5♥ 6♥  2♦ 3♦ 4♦ 5♦ K♦  3♣ 4♣ 5♣ 6♣  2♠ 4♠ 5♠ 8♠ J♠

## How it gets harder
| Fights | Enemy cards | Enemy trinkets | How it plays |
| --- | --- | --- | --- |
| 1 to 3 | mostly 2 to 5, one or two traps | none | like Easy: short-sighted, forgets traps |
| 4 to 6 | 4 to 8, three to six traps | one or two | like Medium: plans ahead, odd mistake |
| 7 to 9 | 5 to 10, up to eight traps | three that work together | like Hard: no slips |

Enemy health climbs from 18 to 37, and the enemies of fights 6, 8 and 9 wear one or two trinkets more than their own.

From turn 31, each turn costs whoever plays it health: 1, 1, 2, 2, 3 and so on. Two careful decks could otherwise go on for over a hundred turns.

## Trinkets

### Aggressive
- **Ember charm:** Your hearts have +1 strength.
- **War drum:** Your first attack each turn has +2 strength.
- **Hot streak:** The first time your attack destroys a monster each turn, draw a card.
- **Long fang:** Your direct attacks deal 2 more damage.

### Staller
- **Bedrock charm:** Your diamonds have +1 strength.
- **Stone skin:** Your monsters have +1 strength while they defend.
- **Thorn collar:** When an attack on your monster fails, the attacker loses 3 more health.
- **Healing spring:** End a turn without attacking to heal 2.

### Fusion heavy
- **Petal charm:** Your clubs have +1 strength.
- **Binding thread:** One fusion each End phase needs no upkeep card.
- **Twin seeds:** You can fuse two monsters with the same number.
- **Pure strain:** Your fusions of two cards of the same suit have +2 strength.
- **Regrowth:** When your fusion is destroyed, its weaker monster returns to your hand.

### Trapper
- **Tide charm:** Your spades have +1 strength.
- **Hair trigger:** The first trap you set each turn is armed right away.
- **Salvage net:** The first trap you use each turn draws you a card.
- **Barbed hook:** Each trap you use deals 2 damage to the other side.
- **Double net:** You can use two traps of the same type in a turn.

### Swarm
- **Pack call:** While you have 3 monsters on the field, each has +2 strength.
- **Small but fierce:** Your 2s, 3s and 4s have +2 strength.
- **Warm nest:** The first time a 2, 3 or 4 of yours is destroyed each turn, draw a card.

### Big monsters
- **Old altar:** Your big monsters need 1 less in sacrifices.
- **Marrow bone:** When you summon a big monster, draw 2 cards.
- **Heavy tread:** When your big monster wins a battle, it deals 4 more damage.

### Any enemy
- **Deep pocket:** Start each match with one more card.
- **Old bandage:** You have 6 more health.

## Builds that should click
- **Little giants:** Small but fierce + Twin seeds + Binding thread. Fuse 4 with 4 for 12 instead of 8, and keep it for free.
- **One suit:** a suit charm + Pure strain. 7♣ with 6♣ becomes 17 instead of 13.
- **Trap engine:** Hair trigger + Salvage net + Barbed hook + Double net. Every trap hurts them and pays for itself.
- **The wall:** Stone skin + Thorn collar + Healing spring + Kings. They hurt themselves on you while you heal.
- **Rush:** War drum + Hot streak + Long fang. Break the first monster, draw, go for the face.
- **Full house:** Pack call + Small but fierce + Warm nest. Three bodies, always, each bigger than it looks.
- **Giant feast:** Old altar + Marrow bone + Heavy tread, paid for with fierce little ones.

## Enemies

### Aggressive
- Strength: Attacks every turn and hits your health early
- Weakness: Few traps. One strong wall stops it, and its hand runs dry
- **Spark Imps** (fights 1 to 3): 2♥ 2♥ 3♥ 3♥ 4♥ 4♥ 5♥ 5♥ 5♥ 6♥  2♣ 3♣ 4♣  3♠ 4♠  K♦. Trinkets: none. Card packs: 6♥ 6♥ or 7♥ 5♥
- **Ember Pack** (fights 4 to 6): 3♥ 3♥ 4♥ 4♥ 5♥ 5♥ 6♥ 6♥ 7♥ 7♥ J♥  4♣ 5♣  4♠ 5♠ K♠  4♦ A♦. Trinkets: War drum. Card packs: 7♥ 7♥ 6♥ or 8♥ 7♥ J♥
- **The Wildfire** (fights 7 to 9): 4♥ 5♥ 5♥ 5♥ 6♥ 6♥ 6♥ 7♥ 7♥ 7♥ 8♥ J♥ K♥  5♣ 6♣  5♠ 7♠ J♠  6♦ K♦. Trinkets: Ember charm, War drum, Long fang. Card packs: 7♥ 7♥ 6♥ or 9♥ 7♥

### Staller
- Strength: Halves, blocks and heals while it builds a wall
- Weakness: Slow to attack, so you have time to fuse. Queens cancel its traps
- **Pebble Watch** (fights 1 to 3): 2♦ 3♦ 3♦ 4♦ 4♦ 5♦ 5♦ 6♦ K♦ A♦  2♣ 3♣  3♥ 4♥  3♠ K♠. Trinkets: none. Card packs: K♦ 6♦ or 7♦ 6♦
- **Crystal Wall** (fights 4 to 6): 3♦ 4♦ 5♦ 5♦ 6♦ 6♦ 7♦ 8♦ K♦ K♦ A♦  4♣ 5♣ 5♣  4♥ 6♥  4♠ K♠. Trinkets: Stone skin. Card packs: K♦ A♦ 7♦ or 8♦ 7♦ 6♦
- **The Mountain** (fights 7 to 9): 4♦ 5♦ 6♦ 6♦ 6♦ 7♦ 7♦ 8♦ 9♦ K♦ K♦ A♦  5♣ 6♣ J♣  5♥ 6♥ Q♥  5♠ 7♠ K♠. Trinkets: Stone skin, Thorn collar, Healing spring. Card packs: K♦ K♦ 7♦ or 10♦ 7♦ 7♦

### Fusion heavy
- Strength: Fuses early into monsters bigger than yours
- Weakness: Upkeep eats its hand. Halve or redirect one big attack and it falls apart
- **Sprout Circle** (fights 1 to 3): 2♣ 2♣ 3♣ 3♣ 4♣ 4♣ 5♣ 5♣ 6♣  2♥ 3♥ 4♥  2♦ 3♦ 5♦  K♠. Trinkets: none. Card packs: 6♣ 6♣ or 7♣ 4♣
- **Grafted Grove** (fights 4 to 6): 2♣ 3♣ 4♣ 4♣ 5♣ 5♣ 6♣ 6♣ 7♣ J♣  3♥ 4♥ 6♥  3♦ 5♦ K♦  2♠ 5♠ Q♠. Trinkets: Binding thread. Card packs: 7♣ 7♣ 6♣ or 7♣ 6♣ J♣
- **The Overgrowth** (fights 7 to 9): 3♣ 4♣ 5♣ 5♣ 6♣ 6♣ 6♣ 7♣ 7♣ 7♣ J♣ Q♣  4♥ 5♥ 7♥  5♦ 6♦ K♦  4♠ 6♠ K♠. Trinkets: Binding thread, Petal charm, Pure strain. Card packs: 7♣ 7♣ 6♣ or 8♣ 7♣ J♣

### Trapper
- Strength: Three traps down at most times, so attacks go wrong
- Weakness: Thin monsters. Send your weakest attacker first to spring the traps
- **Tide Pool** (fights 1 to 3): 2♠ 3♠ 3♠ 4♠ 4♠ 5♠ 5♠ J♠ K♠ Q♠  2♣ 4♣  3♥ 5♥  3♦ A♦. Trinkets: none. Card packs: J♠ 6♠ or K♠ 6♠ or Q♠ 7♠
- **Drowned Court** (fights 4 to 6): 3♠ 4♠ 4♠ 5♠ 5♠ 6♠ 6♠ 7♠ J♠ K♠ Q♠  4♣ 5♣ 5♣  4♥ 6♥ J♥  5♦ A♦. Trinkets: Barbed hook. Card packs: J♠ Q♠ 7♠ or K♠ J♠ 6♠
- **The Undertow** (fights 7 to 9): 4♠ 5♠ 5♠ 6♠ 6♠ 6♠ 7♠ 7♠ 8♠ J♠ J♠ K♠ K♠ Q♠  5♣ 6♣ K♣  5♥ 6♥ J♥  6♦ A♦. Trinkets: Barbed hook, Salvage net, Double net. Card packs: J♠ K♠ Q♠ or K♠ K♠ 7♠

### Swarm
- Strength: Fills its field every turn and never runs out of bodies
- Weakness: Each one is small, so a big attacker deals heavy damage
- **Stray Litter** (fights 1 to 3): 2♣ 2♣ 3♣ 3♣ 4♣  2♥ 3♥ 4♥ 5♥  2♦ 3♦ 4♦  2♠ 3♠ 4♠ K♠. Trinkets: none. Card packs: 4♥ 4♣ K♠ or 4♦ 4♠ 6♥
- **Hungry Nest** (fights 4 to 6): 3♣ 3♣ 4♣ 4♣ 5♣ 6♣  3♥ 4♥ 4♥ 5♥ 6♥ J♥  3♦ 4♦ 4♦ 5♦ K♦  3♠ 4♠ 4♠ 6♠. Trinkets: Warm nest, Small but fierce. Card packs: 4♥ 4♣ 4♠ 6♦ or 7♦ 6♣ J♦
- **The Endless Brood** (fights 7 to 9): 4♣ 4♣ 4♣ 7♣ 7♣ J♣  4♥ 4♥ 4♥ 7♥ J♥  4♦ 4♦ 4♦ 7♦ K♦  4♠ 4♠ 7♠ Q♠. Trinkets: Warm nest, Small but fierce, Pack call. Card packs: 4♥ 4♣ 4♠ 4♦ or 7♣ 7♥

### Big monsters
- Strength: Sacrifices its way to 8s, 9s and 10s
- Weakness: Slow and card hungry. Rush it before the first giant lands
- **Clumsy Calves** (fights 1 to 3): 2♣ 3♣ 4♣ 5♣ 8♣  2♥ 3♥ 4♥ 5♥  2♦ 4♦ 5♦ 8♦  3♠ 4♠ K♠. Trinkets: none. Card packs: 8♣ 5♣ or 8♦ 5♦
- **Titan Camp** (fights 4 to 6): 3♣ 4♣ 5♣ 6♣ 8♣ 9♣  4♥ 5♥ 6♥ 8♥  3♦ 5♦ 6♦ 9♦ K♦  4♠ 5♠ 7♠ J♠. Trinkets: Old altar. Card packs: 9♥ 6♥ 5♥ or 9♦ 7♦ 3♦
- **The Colossus** (fights 7 to 9): 5♣ 6♣ 7♣ 8♣ 10♣  5♥ 6♥ 7♥ 8♥ J♥  5♦ 6♦ 7♦ 9♦ K♦ K♦  6♠ 7♠ 8♠ J♠ K♠. Trinkets: Old altar, Marrow bone, Heavy tread. Card packs: 10♠ 9♠ or 10♥ 7♥ 5♥

## How I read two of your examples
- "Needing one less to fuse": Deion explained on Jan 1 that this means one less to sacrifice, so an 8 needs monsters totaling 7. That is Old altar.
- Binding thread (free upkeep for one fusion) is our own. Deion: "sounds broken as hell but keep it for now and we'll test it". Balance matches compare runs with and without it. Its strength is one number in js/trinkets.js.
- "First trap set each match immediately active": traps already arm at the end of the turn you set them, so once a match would hardly be felt. Hair trigger does it for the first trap each turn.

## Start screen
- Start a run (or Continue your run) is the big button.
- Practice match sits under it: pick the enemy type, how strong its deck is, how well it plays and which deck you bring. The old shared deck match is one of the choices.
- Two players opens Pass & Play and Tabletop.
