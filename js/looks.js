/**
 * The game's looks. A look brings its own cards, sounds and motion, and each is described in one file:
 * js/look-clay.js. This file keeps the list and knows which look is on.
 *
 * A look:
 * - label:  its name in the menu
 * - ready:  only a finished look is offered to players
 * - sounds: event -> { files, volume, wait, at, ladder }, see js/sfx.js
 * - motion: how its cards land, break and fuse, see js/fx.js
 */
const LOOKS = {};

class Look {
    /** The look that is on. The first one in the list unless the player chose another */
    static get current() {
        return LOOKS[Look._name] || LOOKS[Look.names()[0]];
    }

    static get name() {
        return LOOKS[Look._name] ? Look._name : Look.names()[0];
    }

    static names() {
        return Object.keys(LOOKS).filter(name => LOOKS[name].ready);
    }

    /** Where a file of the look that is on lives */
    static file(path) {
        return `assets/looks/${Look.name}/${path}`;
    }

    static load() {
        try { return localStorage.getItem('look'); } catch (e) { return null; }
    }

    static choose(name) {
        if (!Look.names().includes(name)) return;
        Look._name = name;
        try { localStorage.setItem('look', name); } catch (e) { /* this visit only */ }
    }
}
Look._name = Look.load();
