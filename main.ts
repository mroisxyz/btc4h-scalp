// btc4h-entry: bars-replay entrypoint.
// The kit runs this file as `node /bot/main.ts`; every decision lives in src/strategy.ts.
// REV-2: hello is the sole seed; the same strategy instance serves every batch.
import { runBars } from './vendor/makefun-bars.ts';
import type { BarsState, Batch, OrderInput } from './vendor/makefun-bars.ts';
import { createStrategy } from './src/strategy.ts';

type Strategy = { onBatch(state: BarsState, batch: Batch): OrderInput[] };

let strategy: Strategy | null = null;

// The hello line is the only place the universe and starting capital are available.
const onHello = (state: BarsState): void => {
  strategy = createStrategy(state.hello);
};

const onBatch = (state: BarsState, batch: Batch): OrderInput[] => {
  if (strategy === null) return []; // defensive: no hello seen yet
  return strategy.onBatch(state, batch);
};

void runBars({ onHello, onBatch }).catch((err: unknown) => {
  console.error('runBars failed:', err);
  process.exitCode = 1;
});
