# 08: Balance lab

- `node tools/balance.js [games] [--level=medium|hard]`: the bot plays itself at one level, taking turns going first, and prints what wins too often.
- Counts are in tools/sim/tally.js; `simulate.js --balance` produces them. Without that option simulate.js gives the same results as before.
- It reports only. No rule and no bot setting changes here. House rules are left out of this round (decision 3C).

Findings: ../balance-findings.md

Tests: tests/balance.test.js

Status: done
