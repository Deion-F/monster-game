/**
 * The card pictures. They are painted ahead of time, one set for each look (tools/cards), because a picture
 * is far lighter on a phone than a drawing with light and shadow in it.
 *
 * assets/looks/<look>/cards/        every face, as hearts-8.webp, and back.webp
 * assets/looks/<look>/cards/fused/  every pair of monsters that can fuse, as hearts-8+spades-7.webp, the
 *                                   stronger one first
 *
 * A picture is only fetched when its card turns up, or is about to (see expect).
 */
const CardArt = (() => {
    const face = card => card.suit === card.value.toLowerCase() ? 'joker' : `${card.suit}-${card.value}`;

    /** Where the picture of a card lives */
    function url(card) {
        return Look.file(card.isFusion
            ? `cards/fused/${card.fusionCards.map(face).join('+')}.webp`
            : `cards/${face(card)}.webp`);
    }

    /** What to paint a card with. Until a fusion's picture is there, its stronger monster shows */
    function paint(card) {
        return [card, ...(card.isFusion ? [card.fusionCards[0]] : [])].map(c => `url("${url(c)}")`).join(', ');
    }

    const expected = new Map(); // address -> Image, held so that the browser keeps it

    /** Fetch the pictures of cards that may be seen soon, so that they show at once when they are */
    function expect(cards) {
        if (typeof Image === 'undefined') return;
        cards.map(url).filter(address => !expected.has(address)).forEach(address => {
            const image = new Image();
            image.src = address;
            expected.set(address, image);
        });
    }

    const own = look => `assets/looks/${look}/cards/`;
    /** What shows a card picture at this moment: cards, chips, and the start screen's monsters */
    const painted = look => [...document.querySelectorAll('[style*="assets/looks/"]')]
        .filter(el => el.style.backgroundImage.includes(own(look)));
    const pictured = look => [...document.querySelectorAll('img')]
        .filter(el => !el.closest('.theme-options') && (el.getAttribute('src') || '').startsWith(own(look)));

    /** Fetch another look's pictures of everything that shows now. Done when all are there or have failed */
    function fetchFor(look) {
        const now = [...painted(Look.name).flatMap(el => [...el.style.backgroundImage.matchAll(/url\("?([^")]+)"?\)/g)].map(m => m[1])),
            ...pictured(Look.name).map(el => el.getAttribute('src')), `${own(Look.name)}back.webp`];
        return Promise.all([...new Set(now)].map(address => new Promise(resolve => {
            const image = new Image();
            image.onload = image.onerror = resolve;
            image.src = address.replace(own(Look.name), own(look));
        })));
    }

    /** Show everything that was painted in the old look in the one that is on */
    function repaint(old) {
        const change = text => text.replaceAll(own(old), own(Look.name));
        painted(old).forEach(el => { el.style.backgroundImage = change(el.style.backgroundImage); });
        pictured(old).forEach(el => { el.src = change(el.getAttribute('src')); });
    }

    return { url, paint, expect, fetchFor, repaint };
})();
