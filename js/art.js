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

    return { url, paint, expect };
})();
