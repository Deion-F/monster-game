# 07: Phone screens

- Windows up to 900px wide and at least 540px tall show the whole duel on one screen, from the Mobile Board design: top bar, their side, piles and phases, your side, health bars, hand, thumb row.
- Answering an attack with a trap and picking sacrifices open a sheet at the bottom (Mobile React, Mobile Sacrifice). The trap sheet says what the attack and each trap would do.
- By touch, the first tap on a target shows the damage and the second attacks. A mouse still attacks with one click.
- Desktop and Tabletop look and play as before.

Tests: tests/phone.test.js (sheets, two-tap attack, whole random matches on a phone-sized page).

Not checked: how it looks. The tests have no layout, so sizes, scrolling and real touch still need a phone or a real browser.

Status: done, except a look on a real phone
