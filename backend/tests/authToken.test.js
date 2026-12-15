import test from "node:test";
import assert from "node:assert/strict";
import { isTokenOutdated } from "../utils/authToken.js";

const at = (seconds) => new Date(seconds * 1000);

test("token: never changed password -> every token is fine", () => {
  assert.equal(isTokenOutdated(1000, null), false);
});

test("token: made before the password change -> refused", () => {
  assert.equal(isTokenOutdated(1000, at(2000)), true);
});

test("token: made after the password change -> fine", () => {
  assert.equal(isTokenOutdated(3000, at(2000)), false);
});

test("token: the new token given in the same second as the change -> fine", () => {
  assert.equal(isTokenOutdated(2000, new Date(2000400)), false);
});
