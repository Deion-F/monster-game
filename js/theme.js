/**
 * The Theme option: picks which look is on (see js/looks.js), on the start screen and from the menu.
 * The cards, the board, the sounds and the motion all change together, also in the middle of a game.
 */
const Theme = (() => {
    const PLACES = ['theme-options', 'menu-theme-options'];
    const PATIENCE = 2500; // ms to wait for the new pictures on a slow connection
    let latest = 0;

    /** One radio button per finished look, with its Joker as the sample */
    function render() {
        PLACES.forEach(place => {
            const options = document.getElementById(place);
            if (!options) return;
            options.replaceChildren(...Look.names().map(name => {
                const label = document.createElement('label');
                label.className = 'choice theme-choice';
                const input = document.createElement('input');
                input.type = 'radio';
                input.name = place;
                input.value = name;
                input.checked = name === Look.name;
                const body = document.createElement('span');
                const image = document.createElement('img');
                image.src = `assets/looks/${name}/cards/joker.webp`;
                image.alt = '';
                const text = document.createElement('span');
                text.className = 'theme-name';
                text.textContent = LOOKS[name].label;
                body.append(image, text);
                label.append(input, body);
                return label;
            }));
            options.onchange = event => change(event.target.value);
        });
        show(Look.name);
    }

    /** Both pickers and the menu name the same theme */
    function show(name) {
        PLACES.forEach(place => document.querySelectorAll(`#${place} input`).forEach(input => {
            input.checked = input.value === name;
        }));
        const button = document.getElementById('theme-btn');
        if (button) button.textContent = `Theme: ${LOOKS[name].label}`;
    }

    /** Everything that is on the page changes at once, when the new pictures are there */
    async function change(name) {
        const turn = ++latest;
        show(name);
        await Promise.race([CardArt.fetchFor(name), new Promise(resolve => setTimeout(resolve, PATIENCE))]);
        if (turn !== latest) return; // another one was picked in the meantime
        const old = Look.name;
        Look.choose(name);
        CardArt.repaint(old);
        Field.repaint();
        Sfx.preload();
    }

    return { render, change };
})();
