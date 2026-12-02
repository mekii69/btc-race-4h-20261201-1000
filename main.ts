// Dip-buy with a trailing stop, written from scratch for the
// btc-race-4h-20261201-1000 competition (bars-replay/v1, one asset: CBBTC).
//
// Idea: the pool's one-minute closes move only a few basis points most
// minutes, while a full-size round trip costs about 26 bps, so frequent
// scalping pays the pool. This bot trades rarely and only after a real
// pullback, then lets a winner run under a trailing stop instead of
// capping it with a fixed take-profit.
//
// Entry: flat, at least 20 closes seen, and the latest close is at least
// 45 bps below the mean of the last 20 closes. Buy with all cash.
// Exit (checked on every later close, peak updated first): sell everything
// when the close is 60 bps or more below the fill price (hard stop), or
// 80 bps or more below the highest close seen while holding (trailing
// stop), or after 720 bars held. No take-profit: the trailing stop is
// the exit. Nothing else trades.
//
// All arithmetic is exact bigint on the raw price units the harness
// sends, so the same bars always produce the same orders. No clock, no
// network, no files, no randomness: the only state is the close history
// and the current position's fill price, peak close and entry bar.

import {
  runBars,
  type BarsState,
  type Batch,
  type OrderInput,
} from "./vendor/makefun-bars.ts";

const SMA_BARS = 20;
const DIP_BPS = 45;
const STOP_BPS = 60;
const TRAIL_BPS = 80;
const MAX_HOLD_BARS = 720;
const MAX_SLIPPAGE_BPS = 500;
const BPS = 10_000n;

// close <= mean(last 20 closes) * (10000 - 45) / 10000, cross-multiplied
// so no division ever happens: close * 200000 <= sum * 9955.
function isDip(closes: bigint[]): boolean {
  if (closes.length < SMA_BARS) return false;
  let sum = 0n;
  for (let i = closes.length - SMA_BARS; i < closes.length; i++) {
    sum += closes[i]!;
  }
  const close = closes[closes.length - 1]!;
  return close * 200_000n <= sum * 9_955n;
}

const closes: bigint[] = [];
let symbol = "";
let entryPrice: bigint | null = null;
let entryBar = -1;
let peakClose = 0n;

function heldQty(state: BarsState): bigint {
  const pos = state.positions.get(symbol);
  return pos ? pos.qty : 0n;
}

await runBars({
  onHello(state) {
    // One asset in this universe; take the first symbol the hello names.
    symbol = state.hello.symbols[0]!.symbol;
  },

  onBatch(state: BarsState, batch: Batch): OrderInput[] {
    const bar = batch.bars.find((b) => b.symbol === symbol);
    if (bar === undefined) return [];
    const close = BigInt(bar.c);
    closes.push(close);
    const barIndex = closes.length - 1;

    // Fills decided on the previous batch land in this one. A filled buy
    // opens the position we track; a filled sell that empties it clears it.
    for (const fill of batch.fills) {
      if (fill.symbol !== symbol || fill.status !== "filled") continue;
      if (fill.side === "buy") {
        entryPrice = BigInt(fill.price);
        entryBar = barIndex;
        peakClose = close;
      }
    }
    if (heldQty(state) === 0n) {
      entryPrice = null;
      entryBar = -1;
      peakClose = 0n;
    }

    // Warm-up batches take no orders; the history above still counts,
    // because those bars really closed before the scored window.
    if (state.warmingUp) return [];

    const qty = heldQty(state);
    if (qty > 0n && entryPrice !== null) {
      if (close > peakClose) peakClose = close;
      const held = barIndex - entryBar;
      const stopped =
        close * BPS <= entryPrice * (BPS - BigInt(STOP_BPS));
      const trailed =
        close * BPS <= peakClose * (BPS - BigInt(TRAIL_BPS));
      if (stopped || trailed || held >= MAX_HOLD_BARS) {
        entryPrice = null;
        entryBar = -1;
        peakClose = 0n;
        return [
          {
            side: "sell",
            symbol,
            qty,
            max_slippage_bps: MAX_SLIPPAGE_BPS,
          },
        ];
      }
      return [];
    }

    if (qty === 0n && isDip(closes)) {
      const cash = state.cash;
      const minNotional = BigInt(state.hello.fees.min_notional_quote_units);
      if (cash >= minNotional) {
        return [
          {
            side: "buy",
            symbol,
            notional_quote_units: cash,
            max_slippage_bps: MAX_SLIPPAGE_BPS,
          },
        ];
      }
    }
    return [];
  },
});
