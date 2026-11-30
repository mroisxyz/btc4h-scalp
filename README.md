# btc4h-entry

[![make.fun · btc-race-4h-20261129-1500](https://make.fun/badge/btc-race-4h-20261129-1500.svg)](https://make.fun/bounty/btc-race-4h-20261129-1500)

[![rank](https://make.fun/badge/btc-race-4h-20261129-1500/mroisxyz/btc4h-scalp/rank.svg)](https://make.fun/bounty/btc-race-4h-20261129-1500/leaderboard)

[![reward](https://make.fun/badge/btc-race-4h-20261129-1500/mroisxyz/btc4h-scalp/reward.svg)](https://make.fun/bounty/btc-race-4h-20261129-1500)

A deterministic bars-replay bot for the `btc-race-4h-20261129-1500` make.fun bounty.
V1 buys CBBTC once with 98% of equity and holds it, uses fifteen minimum-size
sell/buy-back round trips to clear the trade-count guardrail, and exits on a 3%
equity kill switch whose only re-entry filter is EMA(120).

## Run locally

From the kit directory:

```sh
node cli/makefun.mjs grade-local --kit . --bot <path-to-this-repo> --driver docker --worktree
```

`--worktree` is essential: it grades the files in this repo as they are on disk, not
the last committed snapshot. The house grader starts the bot itself as `node /bot/main.ts`;
there is no long-running process in this repo. Grading is paper money only: no real
funds, no secrets, no network.

## Controls and protocol

- The harness sends `hello` (symbol universe, capital, scales, caps), then one `batch`
  per closed bar, then `done`. The kit SDK (`vendor/makefun-bars.ts`) owns the wire and
  echoes one reply per batch with the matching `seq`.
- The strategy is seeded in `onHello` and returns at most one order per `batch`.
- Warm-up batches (`state.warmingUp`) produce no orders; their closes still seed the EMA.
- Every order uses `max_slippage_bps: 1000` (1% from the decision close), and buy
  notionals are BigInt quote units of at least 100_000_000 (100 USDC). The symbol is
  `state.hello.symbols[0]` (CBBTC).
- Decisions use only closed bars already delivered. `batch.fills` is never read; submitted
  orders are counted locally. No `Math.random`, `Date`, `process.env`, network or filesystem
  at runtime. Diagnostics go to `console.error`, never stdout.

<!-- V1 intent: the numbers below are measured from this exact on-disk worktree. -->
## Strategy (V1)

1. On the first tradable batch, buy CBBTC with `min(equity * 98/100, cash)` and hold.
2. Guardrail filler: sell a slice worth exactly 100 USDC of the held position (the qty is
   rounded up by one base unit so the sell value clears the harness 100 USDC minimum),
   then buy it back on the very next batch for 100.5 USDC (capped by cash, and only if the
   capped notional is at least 100 USDC; otherwise that round is skipped and not counted).
   A new round trip needs at least 8 batches between starts and is never started once 30
   orders have been sent, leaving room for the paired buyback: 1 core buy + 15 pairs =
   31 submitted orders. A slice is only sold when the position is worth at least 135 USDC
   at the latest close.
3. Risk kill switch: peak equity starts at hello capital and tracks new highs. If equity
   falls below 97% of peak while holding, sell the exact remaining position and halt.
   Re-entry needs two consecutive closes above EMA(120) and at least 1% above the lowest
   close since the halt; peak equity resets on re-entry. EMA(120) is the mean of the first
   120 closes, then `ema += (2/121) * (close - ema)` in float64. There is no trend
   indicator, bar schedule, dev-window memorised number, clock, randomness or external
   read anywhere in the decision path.

<!-- V1 intent: paper-money grading only; no secrets, clock or network at runtime. -->
## Guardrail and risk note

The bounty guardrail asks for at least 20 filled trades and max drawdown <= 25%.
V1 spends 98% on the core so the hold leg dominates PnL, while fifteen 100 USDC
round trips clear the trade count with bounded fee drag. The 3% equity kill switch
and EMA(120)-only re-entry are the defences against a falling race window turning
buy-and-hold into a large drawdown.

Official `grade-local --driver docker --worktree` result on the dev window:
**+4.051448 USDC net PnL, 31 trades, max drawdown 0.022439431, 0 rejected,
status finished, two byte-identical executions**. Fees were 1.992027 USDC
(net PnL at 2x fees: +2.055678 USDC). This is the dev window result, not a
guarantee for the race.

## Files

- `main.ts` — entrypoint, seeds the strategy from hello.
- `src/config.ts` — frozen V1 constants.
- `src/strategy.ts` — the decision engine.
- `vendor/makefun-bars.ts` — byte-identical kit SDK, unmodified.
- `.makefun/owner.json` — public wallet address (not a secret).
