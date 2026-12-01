// Frozen strategy constants for the CBBTC bars-replay bot.
// Intent: keep all tunable thresholds in one immutable place.
// Intent: avoid runtime reads of clock, env, or files.
export const CONFIG = Object.freeze({
  symbol: "CBBTC",
  coreWeightBps: 9900,
  sliceQuoteUnits: 100_000_000n,
  buybackQuoteUnits: 100_500_000n,
  minNotionalQuoteUnits: 100_000_000n,
  riskThresholdBps: 9700,
  reentryAbovePct: 1.005,
  emaPeriod: 120,
  roundGapBatches: 8,
  maxSubmittedBeforeRound: 24,
  maxSlippageBps: 10_000,
  baseUnitsExtra: 1n,
});

export const coreWeightBps = CONFIG.coreWeightBps;
export const sliceQuoteUnits = CONFIG.sliceQuoteUnits;
export const buybackQuoteUnits = CONFIG.buybackQuoteUnits;
export const minNotionalQuoteUnits = CONFIG.minNotionalQuoteUnits;
export const riskThresholdBps = CONFIG.riskThresholdBps;
export const reentryAbovePct = CONFIG.reentryAbovePct;
export const emaPeriod = CONFIG.emaPeriod;
export const roundGapBatches = CONFIG.roundGapBatches;
export const maxSubmittedBeforeRound = CONFIG.maxSubmittedBeforeRound;
export const maxSlippageBps = CONFIG.maxSlippageBps;
export const baseUnitsExtra = CONFIG.baseUnitsExtra;