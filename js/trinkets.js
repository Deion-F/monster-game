/**
 * Trinkets: small buffs that are always on, won during a run and worn by enemies too.
 *
 * Each one is a flag on its owner (Player.trinkets). Where it matters the rules ask `player.has('thread')`,
 * so both sides play by the same trinkets and a trinket works the same way for an enemy as for you.
 * Strength from trinkets is worked out from the card's owner (see Trinkets.bonus), never stored on the card.
 * `amount` is the one place to change how strong a trinket is; {n} in its text is that number.
 */
const TRINKETS = {
    // Fire: hit first, hit faces
    ember: { name: 'Ember charm', theme: 'fire', amount: 1, text: 'Your hearts have +{n} strength.' },
    drum: { name: 'War drum', theme: 'fire', amount: 2, text: 'Your first attack each turn has +{n} strength.' },
    streak: { name: 'Hot streak', theme: 'fire', text: 'The first time your attack destroys a monster each turn, draw a card.' },
    fang: { name: 'Long fang', theme: 'fire', amount: 2, text: 'Your direct attacks deal {n} more damage.' },

    // Stone: outlast them
    bedrock: { name: 'Bedrock charm', theme: 'stone', amount: 1, text: 'Your diamonds have +{n} strength.' },
    skin: { name: 'Stone skin', theme: 'stone', amount: 1, text: 'Your monsters have +{n} strength while they defend.' },
    thorns: { name: 'Thorn collar', theme: 'stone', amount: 3, text: 'When an attack on your monster fails, the attacker loses {n} more health.' },
    spring: { name: 'Healing spring', theme: 'stone', amount: 2, text: 'End a turn without attacking to heal {n}.' },

    // Garden: fusions
    petal: { name: 'Petal charm', theme: 'garden', amount: 1, text: 'Your clubs have +{n} strength.' },
    thread: { name: 'Binding thread', theme: 'garden', amount: 1, text: 'One fusion each End phase needs no upkeep card.' },
    twins: { name: 'Twin seeds', theme: 'garden', text: 'You can fuse two monsters with the same number.' },
    strain: { name: 'Pure strain', theme: 'garden', amount: 2, text: 'Your fusions of two cards of the same suit have +{n} strength.' },
    regrowth: { name: 'Regrowth', theme: 'garden', text: 'When your fusion is destroyed, its weaker monster returns to your hand.' },

    // Sea: traps
    tide: { name: 'Tide charm', theme: 'sea', amount: 1, text: 'Your spades have +{n} strength.' },
    trigger: { name: 'Hair trigger', theme: 'sea', text: 'The first trap you set each turn is armed right away.' },
    salvage: { name: 'Salvage net', theme: 'sea', text: 'The first trap you use each turn draws you a card.' },
    barb: { name: 'Barbed hook', theme: 'sea', amount: 2, text: 'Each trap you use deals {n} damage to the other side.' },
    double: { name: 'Double net', theme: 'sea', text: 'You can use two traps of the same type in a turn.' },

    // Brood: many small monsters
    pack: { name: 'Pack call', theme: 'brood', amount: 2, text: 'While you have 3 monsters on the field, each has +{n} strength.' },
    runts: { name: 'Small but fierce', theme: 'brood', amount: 2, text: 'Your 2s, 3s and 4s have +{n} strength.' },
    nest: { name: 'Warm nest', theme: 'brood', text: 'The first time a 2, 3 or 4 of yours is destroyed each turn, draw a card.' },

    // Giants: the 8s, 9s and 10s
    altar: { name: 'Old altar', theme: 'giants', amount: 1, text: 'Your big monsters need {n} less in sacrifices.' },
    marrow: { name: 'Marrow bone', theme: 'giants', amount: 2, text: 'When you summon a big monster, draw {n} cards.' },
    tread: { name: 'Heavy tread', theme: 'giants', amount: 4, text: 'When your big monster wins a battle, it deals {n} more damage.' },

    // Found anywhere
    pocket: { name: 'Deep pocket', theme: null, amount: 1, text: 'Start each match with one more card.' },
    bandage: { name: 'Old bandage', theme: null, amount: 6, text: 'You have {n} more health.' }
};

const Trinkets = (() => {
    const CHARMS = { hearts: 'ember', diamonds: 'bedrock', clubs: 'petal', spades: 'tide' };
    Object.values(TRINKETS).forEach(t => { t.text = t.text.replace('{n}', t.amount); });

    const isRunt = card => ['2', '3', '4'].includes(card.value);

    /** How much a trinket gives its owner: its amount, or 0 without it */
    const amount = (owner, id) => (owner && owner.trinkets && owner.has(id) ? TRINKETS[id].amount : 0);

    /** What a single card's own trinkets add to its number, wherever it is */
    function bonus(card, owner = card.owner) {
        if (!owner || !owner.trinkets || !owner.trinkets.length) return 0;
        return amount(owner, CHARMS[card.suit]) + (isRunt(card) ? amount(owner, 'runts') : 0);
    }

    /** What fusing these two adds on top of both */
    function fusionBonus(card1, card2) {
        return card1.suit === card2.suit ? amount(card1.owner, 'strain') : 0;
    }

    /** What the rest of the field adds to a monster on it */
    function aura(card) {
        const { owner } = card;
        if (!owner || !owner.has('pack')) return 0;
        return owner.monsterSpaces.every(s => s.card) && owner.monsterSpaces.some(s => s.card === card) ? amount(owner, 'pack') : 0;
    }

    return { amount, bonus, fusionBonus, aura, isRunt };
})();
