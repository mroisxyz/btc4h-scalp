// Frozen tunables for the CBBTC buy-and-hold entry.
// Every amount is a raw quote unit (USDC has 6 decimals: 100_000_000n = 100 USDC).
// V1: 98% core, minimum-size 100 USDC fillers, 3% kill switch, EMA120 re-entry.
export const SYMBOL = 'CBBTC' as const;

// Core position: spend 98% of equity, capped by available cash.
export const CORE_WEIGHT_NUM = 98n as const;
export const CORE_WEIGHT_DM = 100n as const;

// V1 intent: minimum-size 100 USDC slices keep each filler's fee drag near-flat.
// Guardrail filler: a 100 USDC slice, bought back at 100.5 USDC next batch.
export const SLICE_QUOTE_UNITS = 100_000_000n;
export const BUYBACK_BUFFER_NUM = 1005n as const;
export const BUYBACK_BUFFER_DM = 1000n as const;
export const MIN_POSITION_VALUE = 135_000_000n;
export const FILLER_GAP_BARS = 8 as const;
export const TARGET_ORDERS = 31 as const;

// V1 intent: a 3% kill switch caps drawdown while EMA120 filters the re-entry.
// Risk: halt below 97% of peak equity, re-enter after two qualifying closes.
export const KILL_DRAWDOWN_NUM = 97n as const;
export const KILL_DRAWDOWN_DM = 100n as const;
export const EMA_SPAN = 120 as const;
export const REENTER_BARS = 2 as const;
export const REENTER_BOUNCE_NUM = 101 as const;
export const REENTER_BOUNCE_DM = 100 as const;

// Order constraints.
export const MAX_SLIPPAGE_BPS = 1000 as const;
export const MIN_NOTIONAL = 100_000_000n;
