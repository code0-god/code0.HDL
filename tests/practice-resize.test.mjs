import assert from "node:assert/strict";
import test from "node:test";
import {
  resizeHeight,
  resizeSplitPercent,
} from "../components/practice/resize-model.ts";

test("workspace height follows the bottom handle and stays bounded", () => {
  assert.equal(resizeHeight(600, 80, 480, 1000, "down"), 680);
  assert.equal(resizeHeight(600, -500, 480, 1000, "down"), 480);
  assert.equal(resizeHeight(900, 500, 480, 1000, "down"), 1000);
});

test("result height grows upward and stays bounded", () => {
  assert.equal(resizeHeight(280, -60, 160, 450, "up"), 340);
  assert.equal(resizeHeight(280, 500, 160, 450, "up"), 160);
  assert.equal(resizeHeight(400, -500, 160, 450, "up"), 450);
});

test("problem width follows the center divider and stays bounded", () => {
  assert.equal(resizeSplitPercent(40, 120, 1200, 25, 60), 50);
  assert.equal(resizeSplitPercent(40, -500, 1200, 25, 60), 25);
  assert.equal(resizeSplitPercent(55, 300, 1200, 25, 60), 60);
  assert.equal(resizeSplitPercent(40, 100, 0, 25, 60), 40);
});
