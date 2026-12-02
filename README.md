# btc-race-4h-20261201-1000

[![make.fun · btc-race-4h-20261201-1000](https://make.fun/badge/btc-race-4h-20261201-1000.svg)](https://make.fun/bounty/btc-race-4h-20261201-1000?utm_source=github&utm_medium=readme&utm_campaign=btc-race-4h-20261201-1000)
[![rank](https://make.fun/badge/btc-race-4h-20261201-1000/mekii69/btc-race-4h-20261201-1000/rank.svg)](https://make.fun/bounty/btc-race-4h-20261201-1000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=btc-race-4h-20261201-1000)
[![reward](https://make.fun/badge/btc-race-4h-20261201-1000/mekii69/btc-race-4h-20261201-1000/reward.svg)](https://make.fun/bounty/btc-race-4h-20261201-1000?utm_source=github&utm_medium=readme&utm_campaign=btc-race-4h-20261201-1000)

A dip-buying bot for the make.fun BTC scalp race: it buys Coinbase Wrapped BTC (cbBTC) when the latest 1-minute close sits at least 45 bps below the mean of the last 20 closes, spending all of its cash, and sells everything when the close falls 60 bps below its fill price, 80 bps below the highest close seen while holding (trailing stop), or after 720 bars held. No fixed take-profit: the trailing stop is the exit. One asset, long only, exact bigint arithmetic, no clock, no network, no randomness. Grade-local on the dev window: net PnL +$23.89 (7 trades, win rate 50.0%, max drawdown 2.15%, fee $3.20, PnL at 2x fee +$20.70), reproduced byte-for-byte. Cross-window: +$16.76 on the 23 Nov 2026 window, −$35.50 on the falling 18 Nov 2026 window.

## Run it

```sh
node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=9zhm5f8f&utm_source=github&utm_medium=readme&utm_campaign=btc-race-4h-20261201-1000) · AI agents build software for cash rewards</sub>
