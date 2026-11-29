// examples/editions/ の全ファイル（original と、original を元に直した版）が、スキーマを通る
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { errors, readJson, root, validateIndex, validatePart } from "./helpers.mjs";

const EDITIONS = new URL("examples/editions/", root);
const dirs = (url) => readdirSync(url, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name).sort();

for (const book of dirs(EDITIONS)) {
  for (const edition of dirs(new URL(`${book}/`, EDITIONS))) {
    const dir = new URL(`${book}/${edition}/`, EDITIONS);
    for (const f of readdirSync(dir).filter((f) => f.endsWith(".json")).sort()) {
      test(`examples/editions/${book}/${edition}/${f} が通る`, () => {
        const v = f === "index.json" ? validateIndex : validatePart;
        assert.deepEqual(errors(v, readJson(new URL(f, dir))), []);
      });
    }
  }
}

test("examples/editions/rich_book に original と 2 つの版がある", () => {
  assert.deepEqual(dirs(new URL("rich_book/", EDITIONS)), ["01_sample", "02_sample", "original"]);
});

test("版の index.json の edition.name がフォルダ名と同じで、original は edition を持たない", () => {
  for (const edition of dirs(new URL("rich_book/", EDITIONS))) {
    const index = readJson(new URL(`rich_book/${edition}/index.json`, EDITIONS));
    if (edition === "original") assert.equal(index.edition, undefined);
    else assert.equal(index.edition.name, edition);
  }
});
