import { test } from "node:test";
import assert from "node:assert/strict";
import { buildProfile, validateAnswers } from "../utils/builderProfile.js";
import { BUILDER_QUESTIONS } from "../utils/builderQuestions.js";

const throws400 = (fn, messagePart) =>
  assert.throws(fn, (err) => err.statusCode === 400 && err.message.includes(messagePart));

test("the question tree is consistent", () => {
  const ids = BUILDER_QUESTIONS.map((q) => q.id);
  assert.equal(new Set(ids).size, ids.length, "question ids must be unique");

  BUILDER_QUESTIONS.forEach((question, index) => {
    for (const [dependsOn, wanted] of Object.entries(question.showIf ?? {})) {
      const parentIndex = ids.indexOf(dependsOn);
      assert.ok(parentIndex >= 0 && parentIndex < index, `${question.id} depends on a later or missing question`);

      const parentValues = BUILDER_QUESTIONS[parentIndex].options.map((o) => o.value);
      for (const value of [wanted].flat()) {
        assert.ok(parentValues.includes(value), `${question.id}: "${dependsOn}" has no option "${value}"`);
      }
    }
  });
});

test("answers are validated", () => {
  throws400(() => validateAnswers(null), "object");
  throws400(() => validateAnswers({ usage: "gaming" }), "budget");
  throws400(() => validateAnswers({ usage: "cooking", budget: 1000 }), "Invalid answer");
  throws400(() => validateAnswers({ usage: "gaming", resolution: "8k", budget: 1000 }), "Invalid answer");
  throws400(() => validateAnswers({ usage: "gaming", budget: 100 }), "between");
  throws400(() => validateAnswers({ usage: "gaming", games: "cs2", budget: 1000 }), "Invalid answer");
});

test("answers to questions that were not shown are ignored", () => {
  const answers = validateAnswers({ usage: "work", resolution: "4k", budget: 1000, unknown: 1 });
  assert.deepEqual(answers, { usage: "work", budget: 1000 });
});

test("competitive gaming needs a fast gaming CPU, not a big graphics card", () => {
  const p = buildProfile({ usage: "gaming", games: ["valorant", "cs2"], refresh_rate: "240", budget: 1000 });
  assert.ok(p.targets.cpuGaming >= 80);
  assert.ok(p.targets.gpu < 6000); // esports games run on much less than AAA games
  assert.ok(p.importance.cpuGaming >= p.importance.gpu - 0.01);
});

test("4K AAA gaming needs a 4K-class card and 16GB VRAM", () => {
  const p = buildProfile({ usage: "gaming", games: ["cyberpunk"], resolution: "4k", graphics: "ultra", budget: 3000 });
  assert.ok(p.targets.gpu >= 31000);
  assert.ok(p.importance.gpu > p.importance.cpuGaming);
  assert.equal(p.min.vramGB, 16);
});

test("a speed nobody asked for doesn't count", () => {
  const p = buildProfile({ usage: "work", work_type: ["web"], budget: 900 });
  assert.equal(p.targets.gpu, 0);
  assert.equal(p.importance.gpu, 0);
  const sum = p.importance.gpu + p.importance.cpuGaming + p.importance.cpuMulti;
  assert.ok(Math.abs(sum - 1) < 0.02);
});

test("VRAM minimums never exceed a real consumer card (24GB)", () => {
  const p = buildProfile({ usage: "ai", ai_task: ["training"], model_size: "large", budget: 5000 });
  assert.equal(p.min.vramGB, 24);
});

test("Blender forces NVIDIA, even when AMD was preferred", () => {
  const p = buildProfile({
    usage: "creative",
    creative_type: ["3d"],
    creative_apps: ["blender"],
    render_engine: "gpu",
    gpu_brand: "amd",
    budget: 2000,
  });
  assert.equal(p.require.nvidia, true);
  assert.equal(p.require.gpuBrand, undefined);
  assert.ok(p.notes.some((n) => n.includes("needs NVIDIA")));
});

test("office work does not need a GPU, unless 3 monitors are used", () => {
  assert.equal(buildProfile({ usage: "work", work_type: ["office"], budget: 600 }).require.gpu, false);
  assert.equal(buildProfile({ usage: "work", monitors: "3", budget: 600 }).require.gpu, true);
});

test("large projects double the RAM, capped at 128GB", () => {
  const p = buildProfile({ usage: "creative", creative_type: ["video"], video_resolution: "6k", project_size: "large", budget: 4000 });
  assert.equal(p.min.ramGB, 128);
});

test("a strict budget offers no premium tier", () => {
  assert.equal(buildProfile({ usage: "work", budget: 800, budget_flex: "strict" }).tiers.premium, undefined);
  assert.equal(buildProfile({ usage: "work", budget: 800 }).tiers.premium, 1.1);
});
