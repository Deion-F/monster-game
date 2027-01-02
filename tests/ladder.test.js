/** The run on the screen: from the first trinket to the next fight, and a practice match against one enemy */
const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const { openPage, skip } = require('./helpers/screen');

const text = (page, selector) => page.$(selector).textContent.replace(/\s+/g, ' ').trim();
const plain = value => JSON.parse(JSON.stringify(value));
const run = page => page.read('Run').now;
const press = (page, words) => {
    const button = page.$$('#run-dialog button').find(b => b.textContent.trim() === words);
    assert.ok(button, `a button that says ${words}`);
    button.click();
};

/** A new run, with its first trinket picked */
function start(options) {
    const page = openPage(options);
    page.click('#home-play');
    page.$$('.run-choice')[0].click();
    return page;
}

/** Fight one of the three and end it */
function fight(page, winner, index = 0) {
    page.$$('.enemy .dialog-button')[index].click();
    const { game } = page.window;
    game.bot.performTurn = async () => {};
    game.endGame(winner);
    return game;
}

describe('A run on the screen', { skip }, () => {
    test('shows three trinkets, then three enemies with their cards and rewards, but not what they are good and bad at', () => {
        const page = openPage();
        page.click('#home-play');
        assert.equal(page.$$('.run-choice').length, 3);
        page.$$('.run-choice')[1].click();
        assert.equal(run(page).trinkets[0], run(page).starters[1]);
        const panels = page.$$('.enemy');
        assert.equal(panels.length, 3);
        const ENEMIES = page.read('ENEMIES'), THEMES = page.read('THEMES'), TRINKETS = page.read('TRINKETS');
        run(page).options.forEach((option, i) => {
            const enemy = ENEMIES[option.enemy], words = panels[i].textContent;
            for (const part of [enemy.name, THEMES[enemy.theme].label]) assert.ok(words.includes(part), part);
            for (const secret of [THEMES[enemy.theme].strength, THEMES[enemy.theme].weakness]) assert.ok(!words.includes(secret), secret);
            const shown = [...panels[i].querySelectorAll('.enemy-part')[0].querySelectorAll('.kit-card-name')]
                .reduce((sum, name) => sum + Number((name.textContent.match(/×(\d+)/) || [0, 1])[1]), 0);
            assert.equal(shown, page.read('readCards')(enemy.deck).length, 'every card of its deck');
            option.rewards.filter(r => r.trinket).forEach(r => assert.ok(words.includes(TRINKETS[r.trinket].text)));
            assert.equal(panels[i].querySelectorAll('.enemy-win .run-cards, .enemy-win .trinket').length, option.rewards.length);
        });
        assert.deepEqual(page.errors, []);
        page.close();
    });

    test('strengths and weaknesses show only in God mode, and such a run no longer counts', () => {
        const page = start();
        const THEMES = page.read('THEMES'), ENEMIES = page.read('ENEMIES');
        const secrets = Object.values(THEMES).flatMap(t => [t.strength, t.weakness]);
        const told = () => secrets.filter(s => page.window.document.body.textContent.includes(s)).length;
        const winWith = index => {
            page.$$('.enemy .dialog-button')[index].click();
            page.click('#bot-trinkets');
            const seen = told();
            page.click('#kit-close');
            page.window.game.endGame('player');
            page.click('#new-game');
            press(page, 'Take nothing');
            press(page, 'Keep them all');
            return seen;
        };
        assert.equal(told(), 0);
        assert.equal(winWith(0), 0, 'not in the match either');
        assert.equal(page.read('Run').record.best, 1);

        press(page, 'God mode');
        assert.match(text(page, '#run-body'), /doesn't count/);
        press(page, 'Turn on');
        assert.equal(page.read('Run').record.runs, 0);
        assert.equal(told(), new Set(run(page).options.map(o => ENEMIES[o.enemy].theme)).size * 2);
        assert.ok(winWith(1) > 0);
        assert.equal(page.window.game.godMode, true);
        assert.equal(page.read('Run').record.best, 1, 'the second win is not a new best');

        press(page, 'God mode');
        press(page, 'Turn off');
        assert.equal(page.$$('#run-dialog .traits').length, 0);
        winWith(0);
        assert.equal(page.window.game.godMode, false);
        assert.equal(page.read('Run').record.best, 1, 'turning it off does not make the run count again');
        assert.deepEqual(page.errors, []);
        page.close();
    });

    test('practice tells what an enemy is good and bad at only with God mode', () => {
        const page = openPage();
        const { strength } = page.read('THEMES').sea;
        const told = () => page.window.document.body.textContent.includes(strength);
        page.click('#home-practice');
        page.click('input[name="practice-enemy"][value="sea"]');
        assert.ok(!told());
        page.click('#god-mode');
        assert.ok(told());
        page.click('#god-mode');
        assert.ok(!told());
        page.close();
    });

    test('a fight is played with your own deck, and the board names the enemy and your trinkets', () => {
        const page = start();
        const option = run(page).options[2];
        page.$$('.enemy .dialog-button')[2].click();
        const { game } = page.window;
        assert.equal(page.$('#run-dialog').open, false);
        assert.ok(game.ownDecks);
        assert.equal(game.bot.name, page.read('ENEMIES')[option.enemy].name);
        assert.match(text(page, '#bot-sub'), /^Fight 1 · /);
        assert.equal(page.$$('#player-trinkets .trinket-icon').length, 1);
        page.click('#bot-trinkets');
        assert.ok(page.$('#kit-dialog').open);
        assert.equal(text(page, '#kit-title'), game.bot.name);
        page.click('#kit-close');
        assert.deepEqual(page.errors, []);
        page.close();
    });

    test('a win leads to a reward, to leaving weak cards behind and to the next fight', () => {
        const page = start();
        const deck = plain(run(page).deck);
        fight(page, 'player');
        assert.match(text(page, '#game-over-message'), /You beat .* with 40 health left/);
        assert.match(text(page, '.recap-furthest'), /1 of 9/);
        assert.equal(text(page, '#new-game'), 'Choose your reward');
        assert.equal(page.read('Progress').record().played, 0, 'the record against the bot is for equal decks');
        page.click('#new-game');
        const rewards = plain(run(page).options[0].rewards);
        const pack = rewards.findIndex(r => r.cards);
        assert.equal(text(page, '#run-title'), 'Take two of these');
        page.$$('.run-choice')[pack].click();
        assert.equal(run(page).deck.length, deck.length + rewards[pack].cards.length);
        assert.equal(page.$$('.run-choice').length, 2, 'the pack is gone, one of the others is still to come');
        press(page, 'That is enough');

        const cells = () => page.$$('.drop-card');
        cells()[0].click();
        cells()[1].click();
        assert.ok(cells()[2].disabled, 'two at most');
        cells()[1].click();
        assert.ok(!cells()[2].disabled, 'and one can stay after all');
        press(page, 'Leave 1 card');
        assert.equal(run(page).deck.length, deck.length + rewards[pack].cards.length - 1);
        assert.equal(run(page).stage, 'choose');
        assert.equal(page.$$('.run-steps .done').length, 1);
        assert.deepEqual(page.errors, []);
        page.close();
    });

    test('a loss costs a life, a draw nothing, and the third loss ends the run', () => {
        const page = start();
        fight(page, 'draw');
        page.click('#new-game');
        assert.equal(page.$$('.life:not(.lost)').length, 3);
        for (const left of [2, 1]) {
            fight(page, 'bot');
            assert.match(text(page, '#game-over-message'), new RegExp(`You have ${left} (life|lives) left`));
            page.click('#new-game');
            assert.equal(page.$$('.life:not(.lost)').length, left);
        }
        fight(page, 'bot');
        assert.equal(text(page, '#new-game'), 'See your run');
        page.click('#new-game');
        assert.equal(text(page, '#run-title'), 'The run is over');
        press(page, 'New run');
        assert.equal(run(page).stage, 'starter');
        assert.equal(run(page).lives, 3);
        assert.deepEqual(page.errors, []);
        page.close();
    });

    test('conceding a fight costs a life too', () => {
        const page = start();
        page.$$('.enemy .dialog-button')[0].click();
        page.window.confirm = () => true;
        page.click('#concede-btn');
        if (page.$('#concede-confirm')) page.click('#concede-confirm');
        assert.equal(run(page).lives, 2);
        page.close();
    });

    test('the start screen goes back to the fight, and on with the run when the game is opened again', () => {
        let page = start();
        page.$$('.enemy .dialog-button')[0].click();
        page.click('#new-game-btn');
        assert.equal(text(page, '#home-play-title'), 'Continue your run');
        assert.equal(text(page, '#home-play-note'), 'Fight 1 of 9 · 3 lives left');
        page.click('#home-play');
        assert.equal(page.$('#welcome-dialog').open, false);
        assert.equal(page.$('#run-dialog').open, false, 'its board was right behind');
        assert.equal(page.window.game.gameOver, false);
        const saved = page.window.localStorage.getItem('run');
        const before = plain(run(page).options);
        page.close();
        page = openPage({ saved: { run: saved } });
        page.click('#home-play');
        assert.deepEqual(plain(run(page).options), before, 'the same three enemies');
        fight(page, 'player', 1);
        assert.equal(run(page).beaten.length, 1);
        page.close();
    });

    test('giving up asks once more, and your deck and trinkets can be looked at on the way', () => {
        const page = start();
        page.click('.run-pack');
        assert.equal(text(page, '#run-title'), 'What you carry');
        press(page, 'Give this run up');
        assert.ok(run(page), 'not yet');
        press(page, 'Press again to give this run up');
        assert.equal(run(page), null);
        assert.ok(page.$('#welcome-dialog').open);
        assert.equal(text(page, '#home-play-title'), 'Start a run');
        page.close();
    });

    test('winning the last fight wins the run', () => {
        const page = start();
        for (let i = 0; i < 9; i++) {
            fight(page, 'player');
            page.click('#new-game');
            while (page.$('.run-choice')) page.$$('.run-choice')[0].click();
            if (i < 8) press(page, 'Keep them all');
        }
        assert.equal(text(page, '#run-title'), 'You beat the ladder!');
        press(page, 'Start screen');
        assert.match(text(page, '#home-player'), /9 of 9.*You won a whole run/);
        assert.deepEqual(page.errors, []);
        page.close();
    });
});

describe('Practice against an enemy', { skip }, () => {
    test('has a theme, a strength, a level and a deck to pick, and is remembered', () => {
        let page = openPage();
        page.click('#home-practice');
        assert.ok(page.$$('.only-enemy').every(el => el.hidden), 'the classic match has one shared deck');
        page.click('input[name="practice-enemy"][value="sea"]');
        assert.ok(page.$$('.only-enemy').every(el => !el.hidden));
        page.click('input[name="practice-tier"][value="3"]');
        page.click('input[name="practice-deck"][value="mirror"]');
        page.click('input[name="bot-level"][value="hard"]');
        page.click('#start-game');
        const { game } = page.window;
        assert.equal(game.bot.name, 'The Undertow');
        assert.equal(game.botLevel, 'hard');
        assert.equal(page.$$('#bot-trinkets .trinket-icon').length, 3);
        game.bot.performTurn = async () => {};
        game.endGame('player');
        assert.equal(text(page, '#new-game'), 'Rematch');
        assert.equal(run(page), null, 'no run came of it');
        page.click('#new-game');
        assert.equal(page.window.game.bot.name, 'The Undertow');
        assert.equal(page.window.game.gameOver, false);
        const saved = page.window.localStorage.getItem('progress');
        assert.deepEqual(page.errors, []);
        page.close();
        page = openPage({ saved: { progress: saved } });
        page.click('#home-practice');
        for (const [name, value] of [['practice-enemy', 'sea'], ['practice-tier', '3'], ['practice-deck', 'mirror'], ['bot-level', 'hard']]) {
            assert.equal(page.$(`input[name="${name}"]:checked`).value, value, name);
        }
        page.close();
    });
});
