import { test } from "node:test";
import assert from "node:assert/strict";
import { runChecks, issuesWith } from "../utils/compatibility.js";

const part = (specs) => ({ specs });

// A fully compatible build, changed one part at a time in the tests below
const goodBuild = () => ({
  cpu: part({ Socket: "AM5", "Power Consumption": 120, "Integrated Graphics": "Yes" }),
  motherboard: part({ Socket: "AM5", "Memory Type": "DDR5", "Form Factor": "ATX", "M2 Slots": 2 }),
  ram: part({ Type: "DDR5" }),
  gpu: part({ "Power Consumption": 220, Length: 300 }),
  storage: part({ Interface: "NVMe" }),
  psu: part({ Wattage: 750 }),
  case: part({
    "Supported Form Factors": ["ATX", "Micro-ATX"],
    "Max GPU Length": 350,
    "Max Cooler Height": 165,
    "Max Radiator Size": 360,
  }),
  cooler: part({ Type: "Air", "Socket Support": ["AM4", "AM5"], "Max TDP": 200, Height: 158 }),
});

const failedPairs = (build) =>
  runChecks(build).checks.filter((c) => !c.compatible).map((c) => c.pair);

test("a compatible build passes every check", () => {
  const result = runChecks(goodBuild());
  assert.equal(result.overallCompatible, true);
  assert.ok(result.checks.length >= 8);
});

test("no parts means nothing is wrong", () => {
  assert.equal(runChecks({}).overallCompatible, true);
});

test("each incompatibility is reported", () => {
  const cases = [
    ["CPU & Motherboard", (b) => (b.motherboard.specs.Socket = "LGA1700")],
    ["RAM & Motherboard", (b) => (b.ram.specs.Type = "DDR4")],
    ["CPU & Cooler", (b) => (b.cooler.specs["Socket Support"] = ["LGA1700"])],
    ["Cooler & CPU Power", (b) => (b.cooler.specs["Max TDP"] = 95)],
    ["Motherboard & Case", (b) => (b.case.specs["Supported Form Factors"] = ["Mini-ITX"])],
    ["GPU & Case", (b) => (b.gpu.specs.Length = 360)],
    ["Cooler & Case", (b) => (b.cooler.specs.Height = 170)],
    ["Storage & Motherboard", (b) => (b.motherboard.specs["M2 Slots"] = 0)],
    ["PSU Power", (b) => (b.psu.specs.Wattage = 300)],
  ];

  for (const [pair, breakIt] of cases) {
    const build = goodBuild();
    breakIt(build);
    assert.deepEqual(failedPairs(build), [pair], `expected only "${pair}" to fail`);
  }
});

test("a liquid cooler radiator must fit the case", () => {
  const build = goodBuild();
  build.cooler = part({ Type: "Liquid", "Socket Support": ["AM5"], "Max TDP": 300, "Radiator Size": 360 });
  build.case.specs["Max Radiator Size"] = 240;
  assert.deepEqual(failedPairs(build), ["Cooler & Case"]);
});

test("no GPU is fine only with integrated graphics", () => {
  const build = goodBuild();
  delete build.gpu;
  assert.equal(runChecks(build).overallCompatible, true);

  build.cpu.specs["Integrated Graphics"] = "No";
  assert.deepEqual(failedPairs(build), ["Graphics Output"]);
});

test("power estimate adds 50W for the rest of the system, PSU rounded up to 50W", () => {
  const result = runChecks(goodBuild());
  assert.equal(result.estimatedPower, 120 + 220 + 50);
  assert.equal(result.recommendedWattage, 550); // 390 * 1.3 = 507 -> 550
});

test("spec values are compared case-insensitively", () => {
  const build = goodBuild();
  build.motherboard.specs.Socket = "am5"; // the CPU says "AM5"
  assert.equal(runChecks(build).overallCompatible, true);
});

test("issuesWith only blames the part being chosen", () => {
  const build = goodBuild();
  build.ram = part({ Type: "DDR4" }); // already wrong with the board

  const am4Board = part({ Socket: "AM4", "Memory Type": "DDR4", "Form Factor": "ATX", "M2 Slots": 1 });
  const issues = issuesWith(build, "motherboard", am4Board);
  assert.equal(issues.length, 1);
  assert.match(issues[0], /socket/i);

  // a fitting board causes nothing new, even though the RAM is still DDR4
  assert.deepEqual(issuesWith(build, "cpu", build.cpu), []);
});
