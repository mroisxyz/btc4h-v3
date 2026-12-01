// Entrypoint: wire the strategy to the bars-replay shim and run until done.
// Intent: keep the entrypoint minimal and deterministic.
import { runBars } from "./vendor/makefun-bars.ts";
import { makeBot } from "./src/strategy.ts";

const bot = makeBot();
await runBars(bot);