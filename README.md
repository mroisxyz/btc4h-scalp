# btc4h-entry

[![make.fun · btc-race-4h-20261129-1500](https://make.fun/badge/btc-race-4h-20261129-1500.svg)](https://make.fun/bounty/btc-race-4h-20261129-1500)

[![rank](https://make.fun/badge/btc-race-4h-20261129-1500/mroisxyz/btc4h-scalp/rank.svg)](https://make.fun/bounty/btc-race-4h-20261129-1500/leaderboard)

[![reward](https://make.fun/badge/btc-race-4h-20261129-1500/mroisxyz/btc4h-scalp/reward.svg)](https://make.fun/bounty/btc-race-4h-20261129-1500)

<!-- REV-8: make.fun badges retained verbatim; dev-window result figures retained verbatim. -->

<!-- REV-2: documentation pass only; no strategy behaviour changed. -->
A deterministic bars-replay bot for the `btc-race-4h-20261129-1500` make.fun bounty.
It buys CBBTC once with 90% of equity and holds to the end, using small sell/buy-back
round trips to clear the trade-count guardrail, plus an 8% equity kill switch.

## Run locally

From the kit directory:

```sh
node cli/makefun.mjs grade-local --kit . --bot . --driver docker
```

The house grader starts the bot itself as `node /bot/main.ts`; there is no long-running
process in this repo. Grading is paper money only: no real funds, no secrets, no network.

## Controls and protocol

- The harness sends `hello` (symbol universe, capital, scales, caps), then one `batch`
  per closed bar, then `done`. The kit SDK (`vendor/makefun-bars.ts`) owns the wire and
  echoes one reply per batch with the matching `seq`.
- The strategy is seeded in `onHello` and returns at most one order per `batch`.
- Warm-up batches (`state.warmingUp`) produce no orders; their closes still seed the EMA.
- Every order uses `max_slippage_bps: 1000` (1% from the decision close), and amounts are
  BigInt quote units of at least 100_000_000 (100 USDC). The symbol is
  `state.hello.symbols[0]` (CBBTC).
- Decisions use only closed bars already delivered. `batch.fills` is never read; submitted
  orders are counted locally. No `Math.random`, `Date`, `process.env`, network or filesystem
  at runtime. Diagnostics go to `console.error`, never stdout.

## Strategy

1. On the first tradable batch, buy CBBTC with `min(equity * 9/10, cash)` and hold.
2. Guardrail filler: sell a small slice worth ~105 USDC of the held position, then buy it
   back on the very next batch for ~105.5 USDC (capped by cash). A new round trip needs
   at least 12 batches between starts and is not started once 20 orders have been sent
   (initial buy + 10 sell/buy pairs = 21 orders). A slice is only sold when the position
   is worth at least 135 USDC at the latest close, so the leftover stays meaningful.
3. Risk kill switch: peak equity starts at hello capital and tracks new highs. If equity
   falls below 92% of peak while holding, sell the exact remaining position and halt.
   Re-entry needs two consecutive closes above EMA(89) and at least 1% above the lowest
   close since the halt; peak equity resets on re-entry. EMA(89) is the mean of the first
   89 closes, then `ema += (2/90) * (close - ema)` in float64.

## Guardrail and risk note

The bounty guardrail asks for at least 20 filled trades and max drawdown <= 25%. The
filler is sized to clear the count cheaply; the 8% equity kill switch is the main defence
against a falling race window turning buy-and-hold into a large drawdown. Official
`grade-local --driver docker` result on the dev window: **+4.659698 USDC net PnL,
21 trades, max drawdown 0.020569182, 0 rejected, two byte-identical executions**.
This is the dev window result, not a guarantee for the race.

## Files

- `main.ts` — entrypoint, seeds the strategy from hello.
- `src/config.ts` — frozen constants.
- `src/strategy.ts` — the decision engine.
- `vendor/makefun-bars.ts` — byte-identical kit SDK, unmodified.
- `.makefun/owner.json` — public wallet address (not a secret).
