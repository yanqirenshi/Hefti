// 8. index.js が export するスキーマと、schema/*.json の中身が一致する
import { test } from "node:test";
import assert from "node:assert/strict";
import * as hefti from "../index.js";
import { INDEX_SCHEMA_FILE, PART_SCHEMA_FILE, loadSchema } from "./helpers.mjs";

test("structureIndexSchema が schema/structure-index.schema.json と一致する", () => {
  assert.deepStrictEqual(hefti.structureIndexSchema, loadSchema(INDEX_SCHEMA_FILE));
});

test("structurePartSchema が schema/structure-part.schema.json と一致する", () => {
  assert.deepStrictEqual(hefti.structurePartSchema, loadSchema(PART_SCHEMA_FILE));
});

test("index.js はスキーマ 2 件だけを export する", () => {
  assert.deepEqual(Object.keys(hefti).sort(), ["structureIndexSchema", "structurePartSchema"]);
});
