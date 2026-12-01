// Decision engine: core position, round trips, and risk-controlled re-entry.
// Intent: make every decision a pure function of the current batch state.
import { coreWeightBps, sliceQuoteUnits, buybackQuoteUnits, minNotionalQuoteUnits, riskThresholdBps, reentryAbovePct, emaPeriod, roundGapBatches, maxSubmittedBeforeRound, maxSlippageBps, baseUnitsExtra } from "./config.ts";
import type { Bot, BarsState, Batch } from "../vendor/makefun-bars.ts";

interface PendingBuyback {
  targetSeq: number;
}

export function makeBot(): Bot {
  const symbol = "CBBTC";

  let peakEquity: bigint | null = null;
  let halted = false;
  let lowPrice: number | null = null;
  let consecutiveAbove = 0;
  let ema: number | null = null;
  let closeHistory: number[] = [];
  let coreEntered = false;
  let lastRoundStartSeq: number | null = null;
  let pendingBuyback: PendingBuyback | null = null;
  let submittedOrders = 0;

  function updateEma(close: number): void {
    closeHistory.push(close);
    if (ema === null) {
      ema = close;
      return;
    }
    const alpha = 2 / (emaPeriod + 1);
    ema = ema + alpha * (close - ema);
  }

  function computeSliceQty(state: BarsState, price: bigint): bigint {
    const sym = state.symbols.get(symbol);
    if (sym === undefined) return 0n;
    const quoteScale = state.hello.capital.quote_scale;
    const qtyScale = sym.qty_scale;
    const priceScale = sym.price_scale;
    const target = sliceQuoteUnits;
    const numerator = target * 10n ** BigInt(qtyScale + priceScale);
    const denominator = price * 10n ** BigInt(quoteScale);
    if (denominator <= 0n) return 0n;
    let qty = numerator / denominator;
    if (numerator % denominator !== 0n) qty += 1n;
    qty += baseUnitsExtra;
    return qty;
  }

  return {
    onBatch(state: BarsState, batch: Batch) {
      const close = state.close(symbol);
      if (close === null) return [];
      const closeNum = Number(close);
      const orders: Array<{ side: "buy" | "sell"; symbol: string; notional_quote_units?: bigint; qty?: bigint; max_slippage_bps: number }> = [];

      updateEma(closeNum);

      const equity = state.equity;
      if (!halted) {
        if (peakEquity === null || equity > peakEquity) peakEquity = equity;
      }

      // Risk: equity below 97% of peak -> sell whole position and halt.
      if (!halted && peakEquity !== null && equity * 10000n < peakEquity * BigInt(riskThresholdBps)) {
        halted = true;
        lowPrice = closeNum;
        consecutiveAbove = 0;
        pendingBuyback = null;
        const pos = state.positions.get(symbol);
        if (pos !== undefined && pos.qty > 0n) {
          orders.push({ side: "sell", symbol, qty: pos.qty, max_slippage_bps: maxSlippageBps });
          submittedOrders += 1;
        }
        return orders as any;
      }

      if (halted) {
        if (lowPrice === null || closeNum < lowPrice) lowPrice = closeNum;
        if (ema !== null && closeNum > ema) consecutiveAbove += 1;
        else consecutiveAbove = 0;

        const posQty = state.positions.get(symbol)?.qty ?? 0n;
        if (posQty === 0n && consecutiveAbove >= 2 && lowPrice !== null && closeNum >= lowPrice * reentryAbovePct) {
          const notional = (state.equity * BigInt(coreWeightBps)) / 10000n;
          if (notional >= minNotionalQuoteUnits) {
            orders.push({ side: "buy", symbol, notional_quote_units: notional, max_slippage_bps: maxSlippageBps });
            submittedOrders += 1;
            halted = false;
            coreEntered = true;
            peakEquity = state.equity;
          }
        }
        return orders as any;
      }

      // Normal mode.
      if (!coreEntered && !state.warmingUp) {
        const notional = (state.equity * BigInt(coreWeightBps)) / 10000n;
        if (notional >= minNotionalQuoteUnits) {
          orders.push({ side: "buy", symbol, notional_quote_units: notional, max_slippage_bps: maxSlippageBps });
          submittedOrders += 1;
          coreEntered = true;
        }
      }

      // Pending buyback for this batch.
      if (pendingBuyback !== null && pendingBuyback.targetSeq === state.seq) {
        const want = buybackQuoteUnits;
        const notional = want < state.cash ? want : state.cash;
        if (notional >= minNotionalQuoteUnits) {
          orders.push({ side: "buy", symbol, notional_quote_units: notional, max_slippage_bps: maxSlippageBps });
          submittedOrders += 1;
        }
        pendingBuyback = null;
      }

      // Round trip start.
      const pos = state.positions.get(symbol);
      if (coreEntered && pos !== undefined && pos.qty > 0n && !state.warmingUp) {
        const canStart = submittedOrders < maxSubmittedBeforeRound && (lastRoundStartSeq === null || state.seq - lastRoundStartSeq >= roundGapBatches);
        if (canStart) {
          const sliceQty = computeSliceQty(state, close);
          if (sliceQty > 0n && sliceQty <= pos.qty) {
            orders.push({ side: "sell", symbol, qty: sliceQty, max_slippage_bps: maxSlippageBps });
            submittedOrders += 1;
            lastRoundStartSeq = state.seq;
            pendingBuyback = { targetSeq: state.seq + 1 };
          }
        }
      }

      return orders as any;
    },
  };
}