# CBBTC paper-trading bot

<!-- Intent: document badges, paper-money scope, strategy, and gates. -->
<!-- Intent: state the 20-trade and 5% drawdown gate. -->

![badge](https://make.fun/badge/btc-race-4h-20261201-1000.svg)
![rank](https://make.fun/badge/btc-race-4h-20261201-1000/hanja/btc4h-v3-entry/rank.svg)
![reward](https://make.fun/badge/btc-race-4h-20261201-1000/hanja/btc4h-v3-entry/reward.svg)

This bot trades paper money only: it starts with 1,000 USDC of simulated capital and never touches real funds.

## Strategy
- Long-only core position: buy 99% of equity on the first tradable batch and hold to the end.
- 12 partial sell/buyback round trips (sell ~100 USDC, buy back ~100.5 USDC next batch), spaced at least 8 batches apart, capped at 24 submitted orders before starting a new round.
- Risk: if equity drops below 97% of peak, liquidate and halt; re-enter only after two consecutive closes above EMA(120) and at least 0.5% above the halt low; reset peak on re-entry.

## Gates
- Dev net PnL > 0.
- Race: at least 20 trades, max drawdown <= 5%.
- Two executions byte-identical.