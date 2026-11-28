// 4. 壊した index・part を拒否する（examples/invalid/）
// 7. sha256 の欠けと誤りを拒否する（index/no_sha256.json と index/sha256_bad.json）
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { errors, readJson, validateIndex, validatePart } from "./helpers.mjs";
import { INDEX_BREAKS, INVALID_DIR, PART_BREAKS, buildInvalid, fileNameOf } from "../scripts/build-invalid.mjs";

const list = (sub) => readdirSync(new URL(`${sub}/`, INVALID_DIR)).sort();

test("examples/invalid/ が scripts/build-invalid.mjs の出力と一致する（作り直し忘れが無い）", () => {
  const expected = buildInvalid();
  const actual = [...list("index").map((f) => `index/${f}`), ...list("part").map((f) => `part/${f}`)];
  assert.deepEqual(actual.sort(), Object.keys(expected).sort());
  for (const [path, text] of Object.entries(expected)) {
    assert.equal(readFileSync(new URL(path, INVALID_DIR), "utf8"), text, path);
  }
});

test("examples/invalid/ の下には index/ と part/ しか無い", () => {
  assert.deepEqual(readdirSync(INVALID_DIR).sort(), ["index", "part"]);
});

for (const how of INDEX_BREAKS) {
  const f = fileNameOf(how);
  test(`examples/invalid/index/${f} を index のスキーマが拒否する`, () => {
    assert.notDeepEqual(errors(validateIndex, readJson(new URL(`index/${f}`, INVALID_DIR))), [], how);
  });
}

for (const how of PART_BREAKS) {
  const f = fileNameOf(how);
  test(`examples/invalid/part/${f} を part のスキーマが拒否する`, () => {
    assert.notDeepEqual(errors(validatePart, readJson(new URL(`part/${f}`, INVALID_DIR))), [], how);
  });
}

test("sha256 の欠けと誤りの見本がある", () => {
  assert.ok(INDEX_BREAKS.includes("no_sha256"));
  assert.ok(INDEX_BREAKS.includes("sha256_bad"));
});
