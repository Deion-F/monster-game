/** The bot's levels, and picking one on the start screen */
const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const { createMatch } = require('./helpers/match');
const { openPage, skip } = require('./helpers/screen');

test('Medium is the bot as tuned in BOT_SETTINGS', () => {
    const m = createMatch();
    const medium = m.read('BOT_LEVELS.medium');
    const settings = m.read('BOT_SETTINGS');
    assert.equal(m.game.botLevel, 'medium');
    assert.equal(medium.mistakeRate, settings.MISTAKE_RATE);
    assert.equal(medium.noise, settings.JUDGEMENT_NOISE);
    assert.equal(medium.planShortlist, settings.PLAN_SHORTLIST);
    assert.equal(m.game.botPlayer.impatience(), 0);
});

test('a new game keeps the level unless another is picked', () => {
    const m = createMatch();
    m.game.startNewGame('Player', 'hard');
    assert.equal(m.game.botPlayer.mistakeRate, 0);
    m.game.startNewGame('Player');
    assert.equal(m.game.botLevel, 'hard');
    m.game.startNewGame('Player', 'medium');
    assert.equal(m.game.botPlayer.noise, 6);
});

test('Hard starts forcing attacks once nobody has lost health for a while', () => {
    const m = createMatch();
    m.game.startNewGame('Player', 'hard');
    const bot = m.game.botPlayer;
    for (let i = 0; i < 7; i++) bot.countQuietTurns();
    assert.equal(bot.impatience(), 0);
    bot.countQuietTurns();
    assert.ok(bot.impatience() > 0);
    m.game.player.takeDamage(1);
    bot.countQuietTurns();
    assert.equal(bot.impatience(), 0);
});

test('Easy leaves some of its traps in hand and judges only its own battle', () => {
    const m = createMatch();
    m.game.startNewGame('Player', 'easy');
    [m.game.player, m.game.bot].forEach(p => m.game.deck.cards.push(...p.hand.splice(0)));
    m.hand(m.game.bot, 'K♥');
    const bot = m.game.botPlayer;
    bot.countUnseenCards();
    const setsTrap = () => bot.chooseSetupPlan(true).actions.some(a => a.type === 'trap');
    bot.forgotten = new Set(m.game.bot.hand);
    assert.equal(setsTrap(), false);
    bot.forgotten = new Set();
    assert.equal(setsTrap(), true);

    let kept = 0;
    for (let i = 0; i < 400; i++) { bot.forgetTraps(); kept += bot.forgotten.size; }
    assert.ok(kept > 120 && kept < 200, `forgot ${kept} of 400`);
});

describe('Start screen', { skip }, () => {
    test('offers each level, Medium first picked, and starts the one chosen', () => {
        const page = openPage();
        const inputs = page.$$('input[name="bot-level"]');
        assert.equal(inputs.map(i => i.value).join(), page.read('Object.keys(BOT_LEVELS).join()'));
        assert.equal(page.$('input[name="bot-level"]:checked').value, 'medium');

        page.click('input[name="bot-level"][value="hard"]');
        assert.equal(page.$('#level-note').textContent, page.read('BOT_LEVELS.hard.note'));
        page.click('#start-game');
        assert.equal(page.window.game.botLevel, 'hard');
        assert.equal(page.$('#bot-sub').textContent, 'Hard difficulty');
        assert.deepEqual(page.errors, []);
        page.close();
    });
});
