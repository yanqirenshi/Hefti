// package.json の version のメジャーと、スキーマ 2 件の properties.version.const が一致する
// （Hefti の版番号は「メジャー = データ形式の版」と決めているため）
import { test } from "node:test";
import assert from "node:assert/strict";
import { INDEX_SCHEMA_FILE, PART_SCHEMA_FILE, loadSchema, readJson, root } from "./helpers.mjs";

const major = Number(readJson(new URL("package.json", root)).version.split(".")[0]);

for (const file of [INDEX_SCHEMA_FILE, PART_SCHEMA_FILE]) {
  test(`package.json の version のメジャーが ${file} の version.const と一致する`, () => {
    assert.equal(loadSchema(file).properties.version.const, major);
  });
}
