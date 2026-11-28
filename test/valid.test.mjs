// 3. examples/valid/ のすべてのファイルが通る
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { errors, readJson, root, validateIndex, validatePart } from "./helpers.mjs";
import { walk } from "../scripts/build-invalid.mjs";

const VALID = new URL("examples/valid/", root);
const books = readdirSync(VALID).sort();
const jsonFiles = (dir) => readdirSync(dir).filter((f) => f.endsWith(".json")).sort();

test("examples/valid/ に見本の本が 8 冊ある", () => {
  assert.equal(books.length, 8, books.join(", "));
});

for (const bookName of books) {
  const dir = new URL(`${bookName}/`, VALID);
  for (const f of jsonFiles(dir)) {
    test(`examples/valid/${bookName}/${f} が通る`, () => {
      const v = f === "index.json" ? validateIndex : validatePart;
      assert.deepEqual(errors(v, readJson(new URL(f, dir))), []);
    });
  }
}

test("見本全体で、すべての種類の要素を含む", () => {
  const kinds = new Set();
  for (const bookName of books) {
    const dir = new URL(`${bookName}/`, VALID);
    for (const f of jsonFiles(dir).filter((f) => f !== "index.json")) {
      for (const n of walk(readJson(new URL(f, dir)).body)) kinds.add(n.type);
    }
  }
  assert.deepEqual([...kinds].sort(), ["caption", "figure", "list", "paragraph", "section", "section_ref", "table"]);
});
