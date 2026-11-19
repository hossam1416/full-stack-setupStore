import { test } from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import Category from "../models/Category.js";
import { getSpecsError, getProductFieldsError } from "../utils/productValidation.js";
import { rateLimit } from "../middleware/rateLimit.js";

const SPECS = [
  { name: "Cores", type: "number", options: [] },
  { name: "Architecture", type: "text", options: [] },
  { name: "Socket", type: "select", options: ["AM4", "AM5"] },
  { name: "Socket Support", type: "multiselect", options: ["AM4", "AM5"] },
];

test("product specs: errors name the exact spec", () => {
  assert.equal(getSpecsError({ Cores: 8, Socket: "AM5", "Socket Support": ["AM4"] }, SPECS), null);
  assert.equal(getSpecsError({ Cores: "" }, SPECS), null); // empty = not filled in

  assert.equal(getSpecsError({ Cores: "8" }, SPECS), '"Cores" must be a number');
  assert.equal(getSpecsError({ Architecture: 5 }, SPECS), '"Architecture" must be text');
  assert.equal(getSpecsError({ Socket: "LGA1700" }, SPECS), '"Socket" must be one of: AM4, AM5');
  assert.equal(getSpecsError({ "Socket Support": "AM4" }, SPECS), '"Socket Support" must be a list of: AM4, AM5');
  assert.equal(getSpecsError({ Color: "Red" }, SPECS), 'Unknown specification "Color" for this category');
  assert.equal(getSpecsError([], SPECS), "Specs must be an object");
});

test("product fields: create needs everything, update only checks what is sent", () => {
  const valid = { name: "RTX 4070", description: "GPU", price: 599 };
  assert.equal(getProductFieldsError(valid), null);
  assert.equal(getProductFieldsError({ ...valid, name: "  " }), "Product name is required");
  assert.equal(getProductFieldsError({ ...valid, price: "599" }), "Price must be a number of 0 or more");
  assert.equal(getProductFieldsError({ ...valid, stock: 1.5 }), "Stock must be a whole number of 0 or more");
  assert.equal(getProductFieldsError({ ...valid, name: { $ne: null } }), "Product name is required");

  assert.equal(getProductFieldsError({ price: 10 }, { partial: true }), null);
  assert.equal(getProductFieldsError({ images: [1] }, { partial: true }), "Images must be a list of URLs");
});

const category = (fields) =>
  new Category({ name: "Test", section: new mongoose.Types.ObjectId(), ...fields });

test("category: builder specs are added, renamed to the exact name, and keep admin options", async () => {
  const cpu = category({
    builderSlot: "cpu",
    specifications: [{ name: "socket", type: "select", options: ["AM5", "AM6"] }],
  });
  await cpu.validate();

  const names = cpu.specifications.map((s) => s.name);
  assert.ok(names.includes("Socket") && !names.includes("socket"));
  assert.ok(names.includes("Performance Score"));
  assert.deepEqual([...cpu.specifications[0].options], ["AM5", "AM6"]);
});

test("category: invalid specifications are rejected", async () => {
  const rejects = (specifications, message) =>
    assert.rejects(category({ specifications }).validate(), (err) => err.message.includes(message));

  await rejects([{ name: "Socket", type: "select" }], "at least one option");
  await rejects([{ name: "A", type: "number" }, { name: "a", type: "text" }], "unique");
  await rejects([{ name: "Ver. 2", type: "text" }], "cannot contain");
  await assert.rejects(
    category({ builderSlot: "gpu", specifications: [{ name: "VRAM", type: "text" }] }).validate(),
    (err) => err.message.includes('"VRAM" must be of type number'),
  );
});

test("rate limiter blocks after max requests per IP", () => {
  const limiter = rateLimit({ windowMs: 60_000, max: 2, message: "slow down" });
  const call = (ip) => {
    let status = 200;
    let nextCalled = false;
    const res = {
      set: () => res,
      status: (code) => ((status = code), res),
      json: () => res,
    };
    limiter({ ip }, res, () => (nextCalled = true));
    return nextCalled ? 200 : status;
  };

  assert.deepEqual([call("1.1.1.1"), call("1.1.1.1"), call("1.1.1.1")], [200, 200, 429]);
  assert.equal(call("2.2.2.2"), 200, "other IPs are not affected");
});
