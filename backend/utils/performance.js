// Hybrid performance score for CPUs and GPUs.
//  - If the admin entered "Performance Score" (a real benchmark), it is used.
//  - Otherwise the score is estimated from the specs.
// All scores end up on a 0-100 scale inside the given list (strongest = 100),
// so admin numbers and estimates can be compared with each other.
import { getNumber } from "./compatibility.js";

// Extra threads (Hyper-Threading / SMT) give roughly 30% of a real core
const SMT_FACTOR = 0.3;

// CPU: multi-core strength ~ cores x clock, plus a bit for the extra threads
const estimateCpu = (product) => {
  const cores = getNumber(product, "Cores");
  const clock = getNumber(product, "Boost Clock"); // GHz
  if (!cores || !clock) return undefined;

  const threads = getNumber(product, "Threads") ?? cores;
  return cores * clock + Math.max(threads - cores, 0) * clock * SMT_FACTOR;
};

// GPU: on modern cards the power draw follows the chip size better than VRAM does.
// This is a rough estimate: real benchmark scores are much more accurate.
const estimateGpu = (product) => {
  const clock = getNumber(product, "Boost Clock"); // MHz
  const power = getNumber(product, "Power Consumption"); // W
  if (!clock || !power) return undefined;

  const vram = getNumber(product, "VRAM") ?? 0;
  return (clock / 1000) * Math.pow(power, 0.7) + vram;
};

const ESTIMATORS = { cpu: estimateCpu, gpu: estimateGpu };

const average = (numbers) =>
  numbers.reduce((sum, n) => sum + n, 0) / numbers.length;

// Returns Map(productId -> { score: 0-100, source: "admin" | "estimated" }).
// Products with neither an admin score nor enough specs are left out:
// the engine cannot judge them, so it will not recommend them.
export const scoreProducts = (products, slot) => {
  const estimate = ESTIMATORS[slot];
  if (!estimate) return new Map();

  const rows = products.map((product) => ({
    id: product._id.toString(),
    admin: getNumber(product, "Performance Score"),
    estimated: estimate(product),
  }));

  // Calibration: estimates are in a different unit than benchmark numbers.
  // Scale them by (average admin / average estimate), measured on the products
  // that have both, or on all products when none has both.
  const both = rows.filter((r) => r.admin && r.estimated);
  const admins = (both.length ? both : rows).map((r) => r.admin).filter(Boolean);
  const estimates = (both.length ? both : rows)
    .map((r) => r.estimated)
    .filter(Boolean);
  const ratio =
    admins.length && estimates.length ? average(admins) / average(estimates) : 1;

  const raw = [];
  for (const row of rows) {
    if (row.admin) {
      raw.push({ id: row.id, value: row.admin, source: "admin" });
    } else if (row.estimated) {
      raw.push({ id: row.id, value: row.estimated * ratio, source: "estimated" });
    }
  }

  const max = Math.max(...raw.map((r) => r.value), 0);

  return new Map(
    raw.map((r) => [
      r.id,
      {
        score: max ? Math.round((r.value / max) * 1000) / 10 : 0,
        source: r.source,
      },
    ]),
  );
};
