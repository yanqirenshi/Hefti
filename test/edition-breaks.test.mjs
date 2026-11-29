// 版（edition・origin・note / notes）の定義のテスト（2.2.0）
// 1. 壊した例（examples/invalid/ の edition_* と、origin・note・notes の違反）が、狙った違反で落ちる
//    - 壊す前の形（正しい edition / origin / note を足しただけのもの）はスキーマを通る
//    - 壊した形のエラーに、壊した箇所の、狙った keyword のエラーがある
// 2. 通るべきものが通る（受け入れる側）
import { test } from "node:test";
import assert from "node:assert/strict";
import { errors, readJson, validateIndex, validatePart } from "./helpers.mjs";
import {
  EDITION,
  EDITION_INDEX_CASES,
  EDITION_PART_CASES,
  FIGURE_ORIGIN,
  INVALID_DIR,
  ORIGIN,
  fileNameOf,
  first,
  loadBase,
  prepareIndex,
  preparePart,
} from "../scripts/build-invalid.mjs";

const describeErrors = (validate) => (validate.errors ?? []).map((e) => `${e.instancePath} ${e.keyword}: ${e.message}`).join("\n");

function assertFailsAt(validate, data, [suffix, keyword]) {
  assert.equal(validate(data), false, "スキーマを通ってしまった");
  const hit = validate.errors.some((e) => e.keyword === keyword && e.instancePath.endsWith(suffix) && (suffix !== "" || /\/[0-9]+$/.test(e.instancePath)));
  assert.ok(hit, `${suffix} の ${keyword} のエラーが無い:\n${describeErrors(validate)}`);
}

// ---------------------------------------------------------------- 1. 壊した例が、狙った違反で落ちる

test(`版の壊した例の数（index ${Object.keys(EDITION_INDEX_CASES).length} 件・part ${Object.keys(EDITION_PART_CASES).length} 件）`, () => {
  assert.ok(Object.keys(EDITION_INDEX_CASES).length >= 20);
  assert.ok(Object.keys(EDITION_PART_CASES).length >= 30);
});

test("壊す前の index（正しい edition を足したもの）は通る", () => {
  const { index } = loadBase();
  prepareIndex(index);
  assert.deepEqual(errors(validateIndex, index), []);
});

for (const [how, c] of Object.entries(EDITION_INDEX_CASES)) {
  test(`examples/invalid/index/${fileNameOf(how)} は ${c.expect[0]} の ${c.expect[1]} で落ちる`, () => {
    assertFailsAt(validateIndex, readJson(new URL(`index/${fileNameOf(how)}`, INVALID_DIR)), c.expect);
  });
}

for (const [how, c] of Object.entries(EDITION_PART_CASES)) {
  test(`examples/invalid/part/${fileNameOf(how)} は、壊す前は通り、${c.expect[0] || "要素"} の ${c.expect[1]} で落ちる`, () => {
    const { parts } = loadBase();
    const [name] = preparePart(parts, how);
    assert.deepEqual(errors(validatePart, parts[name]), [], "壊す前の形が通らない");
    assertFailsAt(validatePart, readJson(new URL(`part/${fileNameOf(how)}`, INVALID_DIR)), c.expect);
  });
}

// ---------------------------------------------------------------- 2. 通るべきものが通る

function indexWith(edit) {
  const { index } = loadBase();
  index.edition = EDITION();
  edit(index.edition, index);
  return index;
}

const indexAccepts = {
  "edition の無い index（original の形）": () => {
    const { index } = loadBase();
    assert.equal("edition" in index, false);
    return index;
  },
  "retired_ids が空": () => indexWith((e) => { e.retired_ids = []; delete e.retired_notes; }),
  "retired_notes が無い": () => indexWith((e) => { delete e.retired_notes; }),
  "retired_notes がある": () => indexWith((e) => { e.retired_notes = { "p2.3": "重複のため消した" }; }),
  "retired_notes が空のオブジェクト": () => indexWith((e) => { e.retired_notes = {}; }),
  "created_at が Z で終わる": () => indexWith((e) => { e.created_at = "2026-11-24T07:36:59Z"; }),
  "created_at の時差が負": () => indexWith((e) => { e.created_at = "2026-11-24T02:36:59-05:00"; }),
  "editor が数字とハイフンだけ（例: 2-pass）": () => indexWith((e) => { e.editor = "2-pass"; }),
  "edition の中の知らないプロパティ": () => indexWith((e) => { e.x_note = { by: "後工程" }; }),
};
for (const [label, make] of Object.entries(indexAccepts)) {
  test(`通る: ${label}`, () => {
    assert.deepEqual(errors(validateIndex, make()), []);
  });
}

/** sized_book の part に手を入れて、そのファイルを返す */
function partWith(kind, edit) {
  const { parts } = loadBase();
  const [name, n] = first(parts, kind);
  edit(n);
  return parts[name];
}

const partAccepts = {
  "origin の ids が空で text が無い（足した文）": () =>
    partWith("paragraph", (n) => { n.sentences[0].origin = { edition: "original", ids: [] }; }),
  "note が空文字": () => partWith("paragraph", (n) => { n.sentences[0].origin = ORIGIN(); n.sentences[0].note = ""; }),
  "origin はあるが note が無い（センテンス）": () => partWith("paragraph", (n) => { n.sentences[0].origin = ORIGIN(); }),
  "分けた文（2 つの文が同じ元の ID を持つ）": () =>
    partWith("paragraph", (n) => {
      n.sentences[0].origin = ORIGIN();
      n.sentences[1].origin = ORIGIN();
    }),
  "リストの項目の中のセンテンスに origin と note": () =>
    partWith("list", (n) => { n.items[0].sentences[0].origin = ORIGIN(); n.items[0].sentences[0].note = "直した"; }),
  "origin はあるが note が無い（キャプション）": () => partWith("caption", (n) => { n.origin = ORIGIN(); }),
  "キャプションに origin と空の note": () => partWith("caption", (n) => { n.origin = ORIGIN(); n.note = ""; }),
  "origin はあるが note が無い（表のセル）": () => partWith("table", (n) => { n.cells[0].origin = { edition: "original", ids: ["t1"], text: "見出し" }; }),
  "表のセルに origin と note": () => partWith("table", (n) => { n.cells[0].origin = ORIGIN(); n.cells[0].note = "全角に直した"; }),
  "origin はあるが notes が無い（図）": () => partWith("figure", (n) => { n.origin = FIGURE_ORIGIN(); }),
  "図の notes のキーが 0 と 10": () => partWith("figure", (n) => { n.origin = FIGURE_ORIGIN(); n.notes = { 0: "補った", 10: "直した" }; }),
  "図の notes が空のオブジェクト": () => partWith("figure", (n) => { n.origin = FIGURE_ORIGIN(); n.notes = {}; }),
  "図の origin の text が空の配列": () => partWith("figure", (n) => { n.origin = { ...FIGURE_ORIGIN(), text: [] }; }),
  "origin の中の知らないプロパティ（センテンス）": () =>
    partWith("paragraph", (n) => { n.sentences[0].origin = { ...ORIGIN(), x_note: 1 }; }),
  "origin の中の知らないプロパティ（図）": () => partWith("figure", (n) => { n.origin = { ...FIGURE_ORIGIN(), x_note: 1 }; }),
};
for (const [label, make] of Object.entries(partAccepts)) {
  test(`通る: ${label}`, () => {
    assert.deepEqual(errors(validatePart, make()), []);
  });
}
