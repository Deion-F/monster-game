/**
 * The enemies of a run. Six themes, each with a strength to respect and a weakness to play into,
 * and three enemies to a theme: early (fights 1 to 3), middle (4 to 6) and late (7 to 9).
 */
const THEMES = {
    fire: {
        label: 'Aggressive', suit: 'hearts',
        strength: 'Attacks every turn and hits your health early',
        weakness: 'Few traps. One strong wall stops it, and its hand runs dry'
    },
    stone: {
        label: 'Staller', suit: 'diamonds',
        strength: 'Halves, blocks and heals while it builds a wall',
        weakness: 'Slow to attack, so you have time to fuse. Queens cancel its traps'
    },
    garden: {
        label: 'Fusion heavy', suit: 'clubs',
        strength: 'Fuses early into monsters bigger than yours',
        weakness: 'Upkeep eats its hand. Halve or redirect one big attack and it falls apart'
    },
    sea: {
        label: 'Trapper', suit: 'spades',
        strength: 'Three traps down at most times, so attacks go wrong',
        weakness: 'Thin monsters. Send your weakest attacker first to spring the traps'
    },
    brood: {
        label: 'Swarm', suit: null,
        strength: 'Fills its field every turn and never runs out of bodies',
        weakness: 'Each one is small, so a big attacker deals heavy damage'
    },
    giants: {
        label: 'Big monsters', suit: null,
        strength: 'Sacrifices its way to 8s, 9s and 10s',
        weakness: 'Slow and card hungry. Rush it before the first giant lands'
    }
};

/**
 * deck: its cards by suit. rewards: card packs it can offer; its trinkets come from its theme.
 * Health and how well it plays come from the fight number (LADDER in js/run.js)
 */
const ENEMIES = {
    sparks: { name: 'Spark Imps', theme: 'fire', tier: 1, face: '5♥', trinkets: [],
        deck: { hearts: '2 2 3 3 4 4 5 5 5 6', clubs: '2 3 4', spades: '3 4', diamonds: 'K' },
        packs: ['6♥ 6♥', '7♥ 5♥'] },
    embers: { name: 'Ember Pack', theme: 'fire', tier: 2, face: '7♥', trinkets: ['drum'],
        deck: { hearts: '3 3 4 4 5 5 6 6 7 7 J', clubs: '4 5', spades: '4 5 K', diamonds: '4 A' },
        packs: ['7♥ 7♥ 6♥', '8♥ 7♥ J♥'] },
    wildfire: { name: 'The Wildfire', theme: 'fire', tier: 3, face: '9♥', trinkets: ['ember', 'drum', 'fang'],
        deck: { hearts: '4 5 5 5 6 6 6 7 7 7 8 J K', clubs: '5 6', spades: '5 7 J', diamonds: '6 K' },
        packs: ['7♥ 7♥ 6♥', '9♥ 7♥'] },

    pebbles: { name: 'Pebble Watch', theme: 'stone', tier: 1, face: '4♦', trinkets: [],
        deck: { diamonds: '2 3 3 4 4 5 5 6 K A', clubs: '2 3', hearts: '3 4', spades: '3 K' },
        packs: ['K♦ 6♦', '7♦ 6♦'] },
    wall: { name: 'Crystal Wall', theme: 'stone', tier: 2, face: '8♦', trinkets: ['skin'],
        deck: { diamonds: '3 4 5 5 6 6 7 8 K K A', clubs: '4 5 5', hearts: '4 6', spades: '4 K' },
        packs: ['K♦ A♦ 7♦', '8♦ 7♦ 6♦'] },
    mountain: { name: 'The Mountain', theme: 'stone', tier: 3, face: '10♦', trinkets: ['skin', 'thorns', 'spring'],
        deck: { diamonds: '4 5 6 6 6 7 7 8 9 K K A', clubs: '5 6 J', hearts: '5 6 Q', spades: '5 7 K' },
        packs: ['K♦ K♦ 7♦', '10♦ 7♦ 7♦'] },

    sprouts: { name: 'Sprout Circle', theme: 'garden', tier: 1, face: '3♣', trinkets: [],
        deck: { clubs: '2 2 3 3 4 4 5 5 6', hearts: '2 3 4', diamonds: '2 3 5', spades: 'K' },
        packs: ['6♣ 6♣', '7♣ 4♣'] },
    grove: { name: 'Grafted Grove', theme: 'garden', tier: 2, face: '6♣', trinkets: ['thread'],
        deck: { clubs: '2 3 4 4 5 5 6 6 7 J', hearts: '3 4 6', diamonds: '3 5 K', spades: '2 5 Q' },
        packs: ['7♣ 7♣ 6♣', '7♣ 6♣ J♣'] },
    overgrowth: { name: 'The Overgrowth', theme: 'garden', tier: 3, face: '9♣', trinkets: ['thread', 'petal', 'strain'],
        deck: { clubs: '3 4 5 5 6 6 6 7 7 7 J Q', hearts: '4 5 7', diamonds: '5 6 K', spades: '4 6 K' },
        packs: ['7♣ 7♣ 6♣', '8♣ 7♣ J♣'] },

    pool: { name: 'Tide Pool', theme: 'sea', tier: 1, face: '4♠', trinkets: [],
        deck: { spades: '2 3 3 4 4 5 5 J K Q', clubs: '2 4', hearts: '3 5', diamonds: '3 A' },
        packs: ['J♠ 6♠', 'K♠ 6♠', 'Q♠ 7♠'] },
    court: { name: 'Drowned Court', theme: 'sea', tier: 2, face: '8♠', trinkets: ['barb'],
        deck: { spades: '3 4 4 5 5 6 6 7 J K Q', clubs: '4 5 K', hearts: '4 6 J', diamonds: '5 A' },
        packs: ['J♠ Q♠ 7♠', 'K♠ J♠ 6♠'] },
    undertow: { name: 'The Undertow', theme: 'sea', tier: 3, face: '10♠', trinkets: ['barb', 'salvage', 'double'],
        deck: { spades: '4 5 5 6 6 6 7 7 8 J J K K Q', clubs: '5 6 K', hearts: '5 6 J', diamonds: '6 A' },
        packs: ['J♠ K♠ Q♠', 'K♠ K♠ 7♠'] },

    litter: { name: 'Stray Litter', theme: 'brood', tier: 1, face: '2♣', trinkets: [],
        deck: { clubs: '2 2 3 3 4', hearts: '2 3 4 5', diamonds: '2 3 4', spades: '2 3 4 K' },
        packs: ['4♥ 4♣ K♠', '4♦ 4♠ 6♥'] },
    hungry: { name: 'Hungry Nest', theme: 'brood', tier: 2, face: '4♥', trinkets: ['nest', 'runts'],
        deck: { clubs: '3 3 4 4 5 6', hearts: '3 4 4 5 6 J', diamonds: '3 4 4 5 K', spades: '3 4 4 6' },
        packs: ['4♥ 4♣ 4♠ 6♦', '7♦ 6♣ J♦'] },
    endless: { name: 'The Endless Brood', theme: 'brood', tier: 3, face: '3♠', trinkets: ['nest', 'runts', 'pack'],
        deck: { clubs: '4 4 4 5 6 7', hearts: '4 4 5 6 7 J', diamonds: '4 4 5 6 7 K', spades: '4 4 5 6 7 Q' },
        packs: ['4♥ 4♣ 4♠ 4♦', '7♣ 7♥'] },

    calves: { name: 'Clumsy Calves', theme: 'giants', tier: 1, face: '8♣', trinkets: [],
        deck: { clubs: '2 3 4 5 8', hearts: '2 3 4 5', diamonds: '2 4 5 8', spades: '3 4 K' },
        packs: ['8♣ 5♣', '8♦ 5♦'] },
    titans: { name: 'Titan Camp', theme: 'giants', tier: 2, face: '9♦', trinkets: ['altar'],
        deck: { clubs: '3 4 5 6 8 9', hearts: '4 5 6 8', diamonds: '3 5 6 9 K', spades: '4 5 7 J' },
        packs: ['9♥ 6♥ 5♥', '9♦ 7♦ 3♦'] },
    colossus: { name: 'The Colossus', theme: 'giants', tier: 3, face: '10♣', trinkets: ['altar', 'marrow', 'tread'],
        deck: { clubs: '4 5 6 7 9', hearts: '4 5 6 8 10', diamonds: '4 5 6 9 K', spades: '5 6 7 8 J K' },
        packs: ['10♠ 9♠', '10♥ 7♥ 5♥'] }
};

/** The deck a run starts with: small monsters, one big one and two traps */
const STARTER_DECK = { hearts: '2 3 4 5 6', diamonds: '2 3 4 5 K', clubs: '3 4 5 6', spades: '2 4 5 8 J' };

/** '5♥ 6♥' or { hearts: '5 6' } as [{ suit, value }] */
function readCards(list) {
    if (typeof list !== 'string') {
        return Object.entries(list).flatMap(([suit, values]) => values.split(' ').map(value => ({ suit, value })));
    }
    const suits = { '♥': 'hearts', '♦': 'diamonds', '♣': 'clubs', '♠': 'spades' };
    return list.split(' ').filter(Boolean).map(name => ({ suit: suits[name.slice(-1)], value: name.slice(0, -1) }));
}
