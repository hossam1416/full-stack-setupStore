import { test } from "node:test";
import assert from "node:assert/strict";
import { scoreProducts } from "../utils/performance.js";
import { P } from "./fixtures/catalog.js";

test("the strongest product scores 100, the rest are relative to it", () => {
  const scores = scoreProducts(
    [
      P("weak", 100, "AMD", { "Performance Score": 10000 }),
      P("strong", 500, "AMD", { "Performance Score": 40000 }),
    ],
    "cpu",
  );

  assert.equal(scores.get("strong").score, 100);
  assert.equal(scores.get("weak").score, 25);
  assert.equal(scores.get("weak").source, "admin");
});

test("missing scores are estimated from the specs", () => {
  const scores = scoreProducts(
    [
      P("6 cores", 100, "AMD", { Cores: 6, Threads: 12, "Boost Clock": 5 }),
      P("16 cores", 500, "AMD", { Cores: 16, Threads: 32, "Boost Clock": 5 }),
    ],
    "cpu",
  );

  assert.equal(scores.get("16 cores").source, "estimated");
  assert.equal(scores.get("16 cores").score, 100);
  assert.ok(scores.get("6 cores").score < 50);
});

test("estimates are calibrated to the admin numbers", () => {
  // Same specs, one with a real benchmark: the estimate lands on the same scale
  const specs = { Cores: 8, Threads: 16, "Boost Clock": 5 };
  const scores = scoreProducts(
    [
      P("benchmarked", 300, "AMD", { ...specs, "Performance Score": 30000 }),
      P("estimated", 300, "AMD", specs),
    ],
    "cpu",
  );

  assert.equal(scores.get("estimated").score, scores.get("benchmarked").score);
});

test("products with no score and missing specs are left out", () => {
  const scores = scoreProducts([P("unknown", 100, "AMD", {})], "gpu");
  assert.equal(scores.has("unknown"), false);
});

test("slots without performance scoring return an empty map", () => {
  assert.equal(scoreProducts([P("ram", 50, "X", {})], "ram").size, 0);
});
