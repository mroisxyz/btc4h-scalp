import type { Hello, BarsState, Batch, OrderInput } from '../vendor/makefun-bars.ts';
import * as CFG from './config.ts';

// REV-2: counters are closure-local and deterministic; no clock, env, fills or randomness.
export interface Strategy {
  onBatch(state: BarsState, batch: Batch): OrderInput[];
}

/** Deterministic CBBTC strategy: one core position, cheap filler round trips, equity kill switch. */
export function createStrategy(hello: Hello): Strategy {
  const meta = hello.symbols[0]!;
  const symbol = meta.symbol;
  // Quote units -> asset units needs 10^(qty_scale+price_scale) / (close * 10^quote_scale).
  const quoteScale = 10n ** BigInt(hello.capital.quote_scale);
  const qtyPriceScale = 10n ** BigInt(meta.qty_scale + meta.price_scale);

  let sentOrders = 0;
  let coreHeld = false;
  let halted = false;
  let peak = BigInt(hello.capital.quote_units);
  let pendingBuyback = false;
  let lastFillerSeq = -1000;

  // EMA(89): seed with the mean of the first 89 closes, then 2/(89+1) recursion in float64.
  let seedSum = 0;
  let seedCount = 0;
  let ema = 0;
  let emaReady = false;

  let haltLow = 0;
  let aboveStreak = 0;

  const buy = (notional: bigint): OrderInput => ({
    side: 'buy', symbol, notional_quote_units: notional, max_slippage_bps: CFG.MAX_SLIPPAGE_BPS,
  });
  const sell = (qty: bigint): OrderInput => ({
    side: 'sell', symbol, qty, max_slippage_bps: CFG.MAX_SLIPPAGE_BPS,
  });
  const capped = (want: bigint, cash: bigint): bigint => (want < cash ? want : cash);

  const updateEma = (close: number): void => {
    if (!emaReady) {
      seedSum += close;
      seedCount += 1;
      if (seedCount >= CFG.EMA_SPAN) {
        ema = seedSum / CFG.EMA_SPAN;
        emaReady = true;
      }
      return;
    }
    ema += (2 / (CFG.EMA_SPAN + 1)) * (close - ema);
  };

  return {
    onBatch(state: BarsState, _batch: Batch): OrderInput[] {
      const closeBig = state.close(symbol);
      if (closeBig !== null) updateEma(Number(closeBig)); // warm-up closes build the EMA too

      if (state.warmingUp) return [];

      if (state.equity > peak) peak = state.equity;
      const close = closeBig === null ? 0 : Number(closeBig);
      const orders: OrderInput[] = [];

      // Kill switch in integer math: 100 * equity < 92 * peak.
      if (!halted && coreHeld && CFG.KILL_DRAWDOWN_DM * state.equity < CFG.KILL_DRAWDOWN_NUM * peak) {
        const pos = state.positions.get(symbol);
        if (pos !== undefined && pos.qty > 0n) orders.push(sell(pos.qty));
        pendingBuyback = false;
        coreHeld = false;
        halted = true;
        haltLow = close;
        aboveStreak = 0;
      }

      if (halted) {
        if (close > 0 && (haltLow === 0 || close < haltLow)) haltLow = close;
        // Re-entry: two consecutive closes above EMA(89) and >= 1% off the halt low.
        const bounced = close > 0 && close * CFG.REENTER_BOUNCE_DM >= CFG.REENTER_BOUNCE_NUM * haltLow;
        aboveStreak = emaReady && close > ema && bounced ? aboveStreak + 1 : 0;
        if (aboveStreak >= CFG.REENTER_BARS) {
          const spend = capped((CFG.CORE_WEIGHT_NUM * state.equity) / CFG.CORE_WEIGHT_DM, state.cash);
          if (spend >= CFG.MIN_NOTIONAL) {
            orders.push(buy(spend));
            coreHeld = true;
            halted = false;
            peak = state.equity;
            haltLow = 0;
            aboveStreak = 0;
          }
        }
      } else if (pendingBuyback) {
        // Complete the previous batch's slice sell on this batch, whatever the gap counter says.
        const want = (CFG.BUYBACK_BUFFER_NUM * CFG.SLICE_QUOTE_UNITS) / CFG.BUYBACK_BUFFER_DM;
        const spend = capped(want, state.cash);
        if (spend >= CFG.MIN_NOTIONAL) orders.push(buy(spend));
        pendingBuyback = false;
      } else if (!coreHeld) {
        // First tradable batch: open the single core position.
        const spend = capped((CFG.CORE_WEIGHT_NUM * state.equity) / CFG.CORE_WEIGHT_DM, state.cash);
        if (spend >= CFG.MIN_NOTIONAL) {
          orders.push(buy(spend));
          coreHeld = true;
        }
      } else if (sentOrders < CFG.TARGET_ORDERS && state.seq - lastFillerSeq >= CFG.FILLER_GAP_BARS) {
        // Slice sizing: sliceQuote * 10^(qty_scale+price_scale) / (close * 10^quote_scale).
        const pos = state.positions.get(symbol);
        if (pos !== undefined && pos.qty > 0n && closeBig !== null && closeBig > 0n
            && state.value(symbol, pos.qty) >= CFG.MIN_POSITION_VALUE) {
          let qty = (CFG.SLICE_QUOTE_UNITS * qtyPriceScale) / (closeBig * quoteScale);
          if (qty > pos.qty) qty = pos.qty;
          if (qty > 0n) {
            orders.push(sell(qty));
            pendingBuyback = true;
            lastFillerSeq = state.seq;
          }
        }
      }

      sentOrders += orders.length; // count what we submit, never batch.fills
      return orders;
    },
  };
}
