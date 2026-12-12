// Hybrid performance scores for CPUs and GPUs.
//  - If the admin entered the score (a real benchmark, see builderSpecs.js), it is used.
//  - Otherwise it is estimated from the specs and scaled to the same unit, using the
//    products that have both (or all products when none has both).
//
// Three metrics:
//   cpuMulti   CPU "Performance Score" (multi-core, Cinebench R23 points)
//   cpuGaming  CPU "Gaming Score"      (Ryzen 7 9800X3D = 100)
//   gpu        GPU "Performance Score" (3DMark Time Spy graphics scale)
// The values are absolute, so the recommender compares them with fixed targets
// ("1440p High needs 16,000"). `score` (0-100, the strongest of the list = 100) is only
// for showing a bar, e.g. the CPU / GPU balance of the manual builder.
import { getNumber } from "./compatibility.js";

// Extra threads (Hyper-Threading / SMT) give roughly 30% of a real core
const SMT_FACTOR = 0.3;

// Multi-core strength ~ cores x clock, plus a bit for the extra threads
const estimateCpuMulti = (product) => {
  const cores = getNumber(product, "Cores");
  const clock = getNumber(product, "Boost Clock"); // GHz
  if (!cores || !clock) return undefined;

  const threads = getNumber(product, "Threads") ?? cores;
  return cores * clock + Math.max(threads - cores, 0) * clock * SMT_FACTOR;
};

// Games use a few fast cores: clock speed counts most, cores up to 8 a little
const estimateCpuGaming = (product) => {
  const cores = getNumber(product, "Cores");
  const clock = getNumber(product, "Boost Clock");
  if (!cores || !clock) return undefined;
  return clock * Math.pow(Math.min(cores, 8), 0.3);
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

// ratio: estimate -> benchmark unit, measured on well-known parts. Used when no product of
// the list has a benchmark score to calibrate with (the admin added parts without scores).
//   Ryzen 9 9950X: estimate 118.6, 42,000 Cinebench points  -> ~354
//   Ryzen 7 9800X3D: estimate 9.9, gaming score 100        -> ~10
//   RTX 4060: estimate 75.6, 10,600 Time Spy                -> ~140
const METRICS = {
  cpuMulti: { spec: "Performance Score", estimate: estimateCpuMulti, ratio: 354 },
  cpuGaming: { spec: "Gaming Score", estimate: estimateCpuGaming, ratio: 10 },
  gpu: { spec: "Performance Score", estimate: estimateGpu, ratio: 140 },
};
// Older name of the metrics, by builder slot
METRICS.cpu = METRICS.cpuMulti;

const average = (numbers) => numbers.reduce((sum, n) => sum + n, 0) / numbers.length;

// Returns Map(productId -> { value, score: 0-100, source: "admin" | "estimated" }).
// Products with neither an admin score nor enough specs are left out:
// the engine cannot judge them, so it will not recommend them.
export const scoreProducts = (products, metric) => {
  const { spec, estimate, ratio: defaultRatio } = METRICS[metric] ?? {};
  if (!spec) return new Map();

  const rows = products.map((product) => ({
    id: product._id.toString(),
    admin: getNumber(product, spec),
    estimated: estimate(product),
  }));

  // Calibration: estimates are in another unit than the benchmark numbers. Measured on the
  // products that have both; without any, the fixed reference ratio of the metric
  const both = rows.filter((r) => r.admin && r.estimated);
  const ratio = both.length
    ? average(both.map((r) => r.admin)) / average(both.map((r) => r.estimated))
    : defaultRatio;

  const raw = [];
  for (const row of rows) {
    if (row.admin) raw.push({ id: row.id, value: row.admin, source: "admin" });
    else if (row.estimated) raw.push({ id: row.id, value: row.estimated * ratio, source: "estimated" });
  }

  const max = Math.max(...raw.map((r) => r.value), 0);

  return new Map(
    raw.map((r) => [
      r.id,
      {
        value: Math.round(r.value * 10) / 10,
        score: max ? Math.round((r.value / max) * 1000) / 10 : 0,
        source: r.source,
      },
    ]),
  );
};
