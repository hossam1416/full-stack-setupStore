// score of each CPU and GPU: the one from the admin, or an estimate from the specs
import { getNumber } from "./compatibility.js";

// a thread is worth about 30% of a core
const SMT_FACTOR = 0.3;

const estimateCpuMulti = (product) => {
  const cores = getNumber(product, "Cores");
  const clock = getNumber(product, "Boost Clock");
  if (!cores || !clock) return undefined;

  const threads = getNumber(product, "Threads") ?? cores;
  return cores * clock + Math.max(threads - cores, 0) * clock * SMT_FACTOR;
};

// games use few cores, so the clock matters more
const estimateCpuGaming = (product) => {
  const cores = getNumber(product, "Cores");
  const clock = getNumber(product, "Boost Clock");
  if (!cores || !clock) return undefined;
  return clock * Math.pow(Math.min(cores, 8), 0.3);
};

// power is a better sign of GPU speed than VRAM
const estimateGpu = (product) => {
  const clock = getNumber(product, "Boost Clock");
  const power = getNumber(product, "Power Consumption");
  if (!clock || !power) return undefined;

  const vram = getNumber(product, "VRAM") ?? 0;
  return (clock / 1000) * Math.pow(power, 0.7) + vram;
};

// used when no product has a real score to compare with
const METRICS = {
  cpuMulti: { spec: "Performance Score", estimate: estimateCpuMulti, ratio: 354 },
  cpuGaming: { spec: "Gaming Score", estimate: estimateCpuGaming, ratio: 10 },
  gpu: { spec: "Performance Score", estimate: estimateGpu, ratio: 140 },
};
METRICS.cpu = METRICS.cpuMulti;

const average = (numbers) => numbers.reduce((sum, n) => sum + n, 0) / numbers.length;

export const scoreProducts = (products, metric) => {
  const { spec, estimate, ratio: defaultRatio } = METRICS[metric] ?? {};
  if (!spec) return new Map();

  const rows = products.map((product) => ({
    id: product._id.toString(),
    admin: getNumber(product, spec),
    estimated: estimate(product),
  }));

  // convert the estimates to the same unit as the real scores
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
