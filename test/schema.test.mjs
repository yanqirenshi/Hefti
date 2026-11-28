// 1. スキーマ自体が draft 2020-12 として正しい
// 2. 別ファイルへの $ref が無い
import { test } from "node:test";
import assert from "node:assert/strict";
import { INDEX_SCHEMA_FILE, PART_SCHEMA_FILE, loadSchema, newAjv } from "./helpers.mjs";

for (const file of [INDEX_SCHEMA_FILE, PART_SCHEMA_FILE]) {
  test(`${file} は draft 2020-12 として正しい`, () => {
    const schema = loadSchema(file);
    assert.equal(schema.$schema, "https://json-schema.org/draft/2020-12/schema");
    const ajv = newAjv();
    assert.equal(ajv.validateSchema(schema), true, JSON.stringify(ajv.errors));
    assert.doesNotThrow(() => ajv.compile(schema));
  });

  test(`${file} は別ファイルへの $ref を使わない（# で始まる参照だけ）`, () => {
    const refs = [];
    const collect = (v) => {
      if (Array.isArray(v)) v.forEach(collect);
      else if (v && typeof v === "object") {
        for (const [k, x] of Object.entries(v)) {
          if (k === "$ref") refs.push(x);
          collect(x);
        }
      }
    };
    collect(loadSchema(file));
    assert.deepEqual(refs.filter((r) => !r.startsWith("#")), []);
  });
}
