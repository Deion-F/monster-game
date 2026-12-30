/** Checks on the files themselves: scripts parse, and the rules text agrees with the settings */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { createMatch, root } = require('./helpers/match');

const read = file => fs.readFileSync(path.join(root, file), 'utf8');

test('every game script parses, and index.html loads each one', () => {
    const page = read('index.html');
    for (const file of fs.readdirSync(path.join(root, 'js'))) {
        assert.doesNotThrow(() => new vm.Script(read(`js/${file}`), { filename: file }));
        assert.ok(page.includes(`src="js/${file}"`), `${file} is not loaded by index.html`);
    }
});

test('the in-game rules only mention reshuffle damage when that rule is on', () => {
    const damage = createMatch().read('GAME_SETTINGS.RESHUFFLE_DAMAGE');
    const line = read('js/tutorial.js').split('\n').find(l => l.includes('When the deck runs out'));
    assert.equal(/damage/.test(line), damage > 0);
});
