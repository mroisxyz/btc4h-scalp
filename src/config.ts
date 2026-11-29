// Frozen tunables for the CBBTC buy-and-hold entry.
// Every amount is a raw quote unit (USDC has 6 decimals: 105_000_000n = 105 USDC).
// REV-2: numerator/denominator pairs stay integral so drawdown checks never use float math.
// REV-4: equity/quote ratios are bigint literals; bounce constants remain numbers for close prices.
export const SYMBOL = 'CBBTC' as const;

// Core position: spend 90% of equity, capped by available cash.
export const CORE_WEIGHT_NUM = 9n as const;
export const CORE_WEIGHT_DM = 10n as const;

// Guardrail filler: a ~105 USDC slice, bought back at 105.5 USDC next batch.
export const SLICE_QUOTE_UNITS = 105_000_000n;
export const BUYBACK_BUFFER_NUM = 1005n as const;
export const BUYBACK_BUFFER_DM = 1000n as const;
export const MIN_POSITION_VALUE = 135_000_000n;
export const FILLER_GAP_BARS = 12 as const;
export const TARGET_ORDERS = 20 as const;

// Risk: halt below 92% of peak equity, re-enter after two qualifying closes.
export const KILL_DRAWDOWN_NUM = 92n as const;
export const KILL_DRAWDOWN_DM = 100n as const;
export const EMA_SPAN = 89 as const;
export const REENTER_BARS = 2 as const;
export const REENTER_BOUNCE_NUM = 101 as const;
export const REENTER_BOUNCE_DM = 100 as const;

// Order constraints.
export const MAX_SLIPPAGE_BPS = 1000 as const;
export const MIN_NOTIONAL = 100_000_000n;
