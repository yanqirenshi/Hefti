// examples/valid/sized_book から、壊した見本 examples/invalid/ を作り直す。
// 1 ファイル 1 違反。ファイル名が違反の内容を表す。
//   examples/invalid/index/<違反>.json   … structure-index.schema.json で拒否されるもの
//   examples/invalid/part/<違反>.json    … structure-part.schema.json で拒否されるもの
// part のファイル名は「<要素の種類>--<変更>」、または「file_<変更>」（ファイル全体の違反）。
// Tyggja の tests/test_schema.py の mutate_index / mutate_part（INDEX_BREAKS / PART_BREAKS）を移したもの。
//
// 使い方: node scripts/build-invalid.mjs
// test/ からは buildInvalid() を呼び、コミットした見本と食い違わないことを確かめる。
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const root = new URL("../", import.meta.url);
const BASE = new URL("examples/valid/sized_book/", root);
export const INVALID_DIR = new URL("examples/invalid/", root);

// 壊す元の part ファイル（file_ で始まる違反を入れるもの）
const FILE_TARGET = "004_s1.1.1.json";

export const INDEX_BREAKS = [
  "no_version",
  "version_1",
  "no_files",
  "no_toc",
  "no_pages",
  "no_source",
  "no_sha256",
  "sha256_bad",
  "page_status",
  "page_no_id",
  "decoration_type",
  "file_no_file",
  "file_name",
  "file_chars_negative",
  "toc_level_0",
  "toc_no_file",
  "toc_id",
  "toc_children_string",
  "split_chars_0",
];

export const PART_BREAKS = [
  "file_no_version",
  "file_version_1",
  "file_no_body",
  "file_no_ancestors",
  "file_ancestor_level_0",
  "file_id",
  "file_body_string",
  "section:type",
  "section:no_id",
  "section:id",
  "section:no_source",
  "section:source_no_hash",
  "section:level_0",
  "section:level_string",
  "section:no_title",
  "section:no_children",
  "section_ref:no_file",
  "section_ref:file_name",
  "section_ref:no_id",
  "section_ref:level_0",
  "section_ref:no_title",
  "paragraph:type",
  "paragraph:id",
  "paragraph:no_source",
  "paragraph:source_string",
  "paragraph:source_block_not_number",
  "paragraph:sentences_string",
  "paragraph:no_sentences",
  "paragraph:sentence_no_text",
  "paragraph:sentence_text_number",
  "paragraph:sentence_id",
  "list:id",
  "list:no_items",
  "list:item_no_sentences",
  "list:item_id",
  "list:no_source",
  "figure:id",
  "figure:text_string",
  "figure:no_source",
  "table:id",
  "table:no_cells",
  "table:cell_row_negative",
  "table:cell_col_negative",
  "table:cell_row_span_0",
  "table:cell_col_span_0",
  "table:cell_no_text",
  "table:no_source",
  "caption:id",
  "caption:no_text",
  "caption:no_source",
];

// ---------------------------------------------------------------- 版（edition・origin・note）の違反（2.2.0 で追加）
// 元の sized_book には版の情報が無いので、まず正しい edition / origin / note を足し（prepare）、
// そこから 1 か所だけ壊す（break）。prepare だけを当てたものはスキーマを通る（test/edition-breaks.test.mjs）。
// expect は、壊した箇所で出るはずのエラー: [instancePath の末尾, ajv の keyword]。

/** 正しい edition（examples/editions/ の版と同じ形） */
export const EDITION = () => ({
  name: "01_fix",
  base: "original",
  editor: "ocr-fix",
  created_at: "2026-11-24T16:36:59+09:00",
  retired_ids: ["p2.3"],
  retired_notes: { "p2.3": "重複のため消した" },
});
/** 正しい origin（センテンス・キャプション・セル） */
export const ORIGIN = () => ({ edition: "original", ids: ["p1.1"], text: "元の文。" });
/** 正しい origin（図。text は文字列の配列） */
export const FIGURE_ORIGIN = () => ({ edition: "original", ids: ["f1"], text: ["元の図の文字"] });

const ed = (fn, expect) => ({ break: (index) => fn(index.edition), expect });
export const EDITION_INDEX_CASES = {
  edition_string: { break: (index) => set(index, "edition", "01_fix"), expect: ["/edition", "type"] },
  edition_no_name: ed((e) => del(e, "name"), ["/edition", "required"]),
  edition_no_base: ed((e) => del(e, "base"), ["/edition", "required"]),
  edition_no_editor: ed((e) => del(e, "editor"), ["/edition", "required"]),
  edition_no_created_at: ed((e) => del(e, "created_at"), ["/edition", "required"]),
  edition_no_retired_ids: ed((e) => del(e, "retired_ids"), ["/edition", "required"]),
  edition_name_empty: ed((e) => set(e, "name", ""), ["/edition/name", "minLength"]),
  edition_name_number: ed((e) => set(e, "name", 1), ["/edition/name", "type"]),
  edition_base_empty: ed((e) => set(e, "base", ""), ["/edition/base", "minLength"]),
  edition_base_number: ed((e) => set(e, "base", 1), ["/edition/base", "type"]),
  edition_editor_uppercase: ed((e) => set(e, "editor", "OCR-fix"), ["/edition/editor", "pattern"]),
  edition_editor_underscore: ed((e) => set(e, "editor", "ocr_fix"), ["/edition/editor", "pattern"]),
  edition_editor_hyphens_only: ed((e) => set(e, "editor", "---"), ["/edition/editor", "pattern"]),
  edition_editor_empty: ed((e) => set(e, "editor", ""), ["/edition/editor", "pattern"]),
  edition_editor_number: ed((e) => set(e, "editor", 1), ["/edition/editor", "type"]),
  edition_created_at_no_offset: ed((e) => set(e, "created_at", "2026-11-24T16:36:59"), ["/edition/created_at", "pattern"]),
  edition_created_at_fraction: ed((e) => set(e, "created_at", "2026-11-24T16:36:59.123+09:00"), ["/edition/created_at", "pattern"]),
  edition_created_at_date_only: ed((e) => set(e, "created_at", "2026-11-24"), ["/edition/created_at", "pattern"]),
  edition_created_at_no_seconds: ed((e) => set(e, "created_at", "2026-11-24T16:36+09:00"), ["/edition/created_at", "pattern"]),
  edition_created_at_space: ed((e) => set(e, "created_at", "2026-11-24 16:36:59+09:00"), ["/edition/created_at", "pattern"]),
  edition_created_at_number: ed((e) => set(e, "created_at", 1764000000), ["/edition/created_at", "type"]),
  edition_retired_ids_duplicate: ed((e) => set(e, "retired_ids", ["p2.3", "p2.3"]), ["/edition/retired_ids", "uniqueItems"]),
  edition_retired_ids_number_item: ed((e) => set(e, "retired_ids", ["p2.3", 1]), ["/edition/retired_ids/1", "type"]),
  edition_retired_ids_string: ed((e) => set(e, "retired_ids", "p2.3"), ["/edition/retired_ids", "type"]),
  edition_retired_notes_number_value: ed((e) => set(e.retired_notes, "p2.3", 1), ["/edition/retired_notes/p2.3", "type"]),
  edition_retired_notes_string: ed((e) => set(e, "retired_notes", "重複のため消した"), ["/edition/retired_notes", "type"]),
};

/** edition の違反の prepare: 正しい edition を足す（edition_string も、足してから壊す） */
export function prepareIndex(index) {
  index.edition = EDITION();
}

// part の違反。target は要素（first で見つけたもの）から、origin / note を足す先を選ぶ。
// prepare は正しいものを足す。break は 1 か所だけ壊す。
const sentenceOf = (n) => n.sentences[0];
const itemSentenceOf = (n) => n.items[0].sentences[0];
const self = (n) => n;
const cellOf = (n) => n.cells[0];
const withOrigin = (o) => { o.origin = ORIGIN(); };
const withNote = (o) => { o.origin = ORIGIN(); o.note = "直した"; };
const withFigureOrigin = (o) => { o.origin = FIGURE_ORIGIN(); };
const withNotes = (o) => { o.origin = FIGURE_ORIGIN(); o.notes = { 0: "欠けを補った" }; };
const nothing = () => {};

const originCases = (prefix, target, at) => ({
  [`${prefix}origin_string`]: { target, prepare: withOrigin, break: (o) => set(o, "origin", "original"), expect: [`${at}/origin`, "type"] },
  [`${prefix}origin_no_edition`]: { target, prepare: withOrigin, break: (o) => del(o.origin, "edition"), expect: [`${at}/origin`, "required"] },
  [`${prefix}origin_edition_empty`]: { target, prepare: withOrigin, break: (o) => set(o.origin, "edition", ""), expect: [`${at}/origin/edition`, "minLength"] },
  [`${prefix}origin_edition_number`]: { target, prepare: withOrigin, break: (o) => set(o.origin, "edition", 1), expect: [`${at}/origin/edition`, "type"] },
  [`${prefix}origin_no_ids`]: { target, prepare: withOrigin, break: (o) => del(o.origin, "ids"), expect: [`${at}/origin`, "required"] },
  [`${prefix}origin_ids_string`]: { target, prepare: withOrigin, break: (o) => set(o.origin, "ids", "p1.1"), expect: [`${at}/origin/ids`, "type"] },
  [`${prefix}origin_ids_number_item`]: { target, prepare: withOrigin, break: (o) => set(o.origin, "ids", [1]), expect: [`${at}/origin/ids/0`, "type"] },
  [`${prefix}origin_text_array`]: { target, prepare: withOrigin, break: (o) => set(o.origin, "text", ["元の文。"]), expect: [`${at}/origin/text`, "type"] },
});
const noteCases = (prefix, target, at) => ({
  [`${prefix}note_no_origin`]: { target, prepare: nothing, break: (o) => { o.note = "直した"; }, expect: [at, "dependentRequired"] },
  [`${prefix}note_number`]: { target, prepare: withNote, break: (o) => set(o, "note", 1), expect: [`${at}/note`, "type"] },
});

export const EDITION_PART_CASES = {
  // パラグラフのセンテンス（origin の形はここで一通り確かめる）
  ...Object.fromEntries(Object.entries({ ...noteCases("sentence_", sentenceOf, "/sentences/0"), ...originCases("sentence_", sentenceOf, "/sentences/0") }).map(([k, v]) => [`paragraph:${k}`, v])),
  // リストの項目の中のセンテンス（同じセンテンスの定義が使われる）
  "list:item_sentence_note_no_origin": noteCases("", itemSentenceOf, "/items/0/sentences/0").note_no_origin,
  "list:item_sentence_note_number": noteCases("", itemSentenceOf, "/items/0/sentences/0").note_number,
  "list:item_sentence_origin_no_ids": originCases("", itemSentenceOf, "/items/0/sentences/0").origin_no_ids,
  "list:item_sentence_origin_text_array": originCases("", itemSentenceOf, "/items/0/sentences/0").origin_text_array,
  // キャプション
  "caption:note_no_origin": noteCases("", self, "").note_no_origin,
  "caption:note_number": noteCases("", self, "").note_number,
  "caption:origin_no_edition": originCases("", self, "").origin_no_edition,
  "caption:origin_ids_string": originCases("", self, "").origin_ids_string,
  "caption:origin_text_array": originCases("", self, "").origin_text_array,
  // 表のセル
  "table:cell_note_no_origin": noteCases("", cellOf, "/cells/0").note_no_origin,
  "table:cell_note_number": noteCases("", cellOf, "/cells/0").note_number,
  "table:cell_origin_no_edition": originCases("", cellOf, "/cells/0").origin_no_edition,
  "table:cell_origin_ids_string": originCases("", cellOf, "/cells/0").origin_ids_string,
  "table:cell_origin_text_array": originCases("", cellOf, "/cells/0").origin_text_array,
  // 図（origin は figureOrigin、直した理由は notes）
  "figure:notes_no_origin": { target: self, prepare: nothing, break: (o) => { o.notes = { 0: "欠けを補った" }; }, expect: ["", "dependentRequired"] },
  "figure:notes_string": { target: self, prepare: withNotes, break: (o) => set(o, "notes", "欠けを補った"), expect: ["/notes", "type"] },
  "figure:notes_key_letter": { target: self, prepare: withNotes, break: (o) => { o.notes = { a: "欠けを補った" }; }, expect: ["/notes", "propertyNames"] },
  "figure:notes_key_leading_zero": { target: self, prepare: withNotes, break: (o) => { o.notes = { "01": "欠けを補った" }; }, expect: ["/notes", "propertyNames"] },
  "figure:notes_key_negative": { target: self, prepare: withNotes, break: (o) => { o.notes = { "-1": "欠けを補った" }; }, expect: ["/notes", "propertyNames"] },
  "figure:notes_value_number": { target: self, prepare: withNotes, break: (o) => set(o.notes, "0", 1), expect: ["/notes/0", "type"] },
  "figure:origin_string": { target: self, prepare: withFigureOrigin, break: (o) => set(o, "origin", "original"), expect: ["/origin", "type"] },
  "figure:origin_no_edition": { target: self, prepare: withFigureOrigin, break: (o) => del(o.origin, "edition"), expect: ["/origin", "required"] },
  "figure:origin_edition_empty": { target: self, prepare: withFigureOrigin, break: (o) => set(o.origin, "edition", ""), expect: ["/origin/edition", "minLength"] },
  "figure:origin_no_ids": { target: self, prepare: withFigureOrigin, break: (o) => del(o.origin, "ids"), expect: ["/origin", "required"] },
  "figure:origin_ids_string": { target: self, prepare: withFigureOrigin, break: (o) => set(o.origin, "ids", "f1"), expect: ["/origin/ids", "type"] },
  "figure:origin_text_string": { target: self, prepare: withFigureOrigin, break: (o) => set(o.origin, "text", "元の図の文字"), expect: ["/origin/text", "type"] },
  "figure:origin_text_number_item": { target: self, prepare: withFigureOrigin, break: (o) => set(o.origin, "text", [1]), expect: ["/origin/text/0", "type"] },
};

/** part の版の違反の prepare。正しい origin / note を足した要素の、[ファイル名, 足した先] を返す。 */
export function preparePart(parts, how) {
  const c = EDITION_PART_CASES[how];
  const [name, n] = first(parts, how.split(":")[0]);
  const target = c.target(n);
  c.prepare(target);
  return [name, target];
}

INDEX_BREAKS.push(...Object.keys(EDITION_INDEX_CASES));
PART_BREAKS.push(...Object.keys(EDITION_PART_CASES));

/** 違反の名前 → 見本のファイル名（":" は Windows のファイル名に使えないので "--" にする） */
export const fileNameOf = (how) => `${how.replace(":", "--")}.json`;

export function loadBase() {
  const read = (name) => JSON.parse(readFileSync(new URL(name, BASE), "utf8"));
  const parts = {};
  for (const name of readdirSync(BASE).sort()) {
    if (name !== "index.json") parts[name] = read(name);
  }
  return { index: read("index.json"), parts };
}

/** body 以下の要素を出現順にたどる（section の中には入る。section_ref の先には入らない） */
export function* walk(nodes) {
  for (const n of nodes) {
    yield n;
    if (n.type === "section") yield* walk(n.children);
  }
}

export function first(parts, type) {
  for (const [name, data] of Object.entries(parts)) {
    for (const n of walk(data.body)) if (n.type === type) return [name, n];
  }
  throw new Error(`元の見本に ${type} がありません`);
}

// Python の del と同じく、無いものを消そうとしたら止める（違反が入らないまま見本ができるのを防ぐ）
function del(obj, key) {
  if (!(key in obj)) throw new Error(`消す対象 ${key} がありません`);
  delete obj[key];
}
function set(obj, key, value) {
  if (!(key in obj)) throw new Error(`書き換える対象 ${key} がありません`);
  obj[key] = value;
}

export function mutateIndex(index, how) {
  if (how in EDITION_INDEX_CASES) {
    prepareIndex(index);
    return EDITION_INDEX_CASES[how].break(index);
  }
  const page = index.pages[0];
  switch (how) {
    case "no_version": return del(index, "version");
    case "version_1": return set(index, "version", 1);
    case "no_files": return del(index, "files");
    case "no_toc": return del(index, "toc");
    case "no_pages": return del(index, "pages");
    case "no_source": return del(index, "source");
    case "no_sha256": return del(index.source, "sha256");
    case "sha256_bad": return set(index.source, "sha256", "ABC");
    case "page_status": return set(page, "status", "broken");
    case "page_no_id": return del(page, "id");
    case "decoration_type": return set(page.decorations[0], "type", "body");
    case "file_no_file": return del(index.files[0], "file");
    case "file_name": return set(index.files[1], "file", "s1.json");
    case "file_chars_negative": return set(index.files[0], "chars", -1);
    case "toc_level_0": return set(index.toc[0], "level", 0);
    case "toc_no_file": return del(index.toc[0], "file");
    case "toc_id": return set(index.toc[0], "id", "chapter1");
    case "toc_children_string": return set(index.toc[0], "children", "s1.1");
    case "split_chars_0": return set(index, "split_chars", 0);
    default: throw new Error(how);
  }
}

/** 分けたファイルの 1 つを壊す。壊したファイル名を返す。 */
export function mutatePart(parts, how) {
  if (how in EDITION_PART_CASES) {
    const [name, target] = preparePart(parts, how);
    EDITION_PART_CASES[how].break(target);
    return name;
  }
  if (how.startsWith("file_")) {
    const data = parts[FILE_TARGET];
    switch (how) {
      case "file_no_version": del(data, "version"); break;
      case "file_version_1": set(data, "version", 1); break;
      case "file_no_body": del(data, "body"); break;
      case "file_no_ancestors": del(data, "ancestors"); break;
      case "file_ancestor_level_0": set(data.ancestors[0], "level", 0); break;
      case "file_id": set(data, "id", "section 1"); break;
      case "file_body_string": set(data, "body", "本文"); break;
      default: throw new Error(how);
    }
    return FILE_TARGET;
  }
  const [kind, change] = how.split(":");
  const [name, n] = first(parts, kind);
  switch (change) {
    case "type": set(n, "type", "chapter"); break;
    case "no_id": del(n, "id"); break;
    case "id": set(n, "id", "X-1"); break;
    case "no_source": del(n, "source"); break;
    case "source_no_hash": set(n, "source", ["p0001_0"]); break;
    case "source_string": set(n, "source", "p0001_0#1"); break;
    case "source_block_not_number": set(n, "source", ["p0001_0#x"]); break;
    case "level_0": set(n, "level", 0); break;
    case "level_string": set(n, "level", "1"); break;
    case "no_title": del(n, "title"); break;
    case "no_children": del(n, "children"); break;
    case "no_file": del(n, "file"); break;
    case "file_name": set(n, "file", "s1.1.json"); break;
    case "sentences_string": set(n, "sentences", "一文目。二文目。"); break;
    case "no_sentences": del(n, "sentences"); break;
    case "sentence_no_text": del(n.sentences[0], "text"); break;
    case "sentence_text_number": set(n.sentences[0], "text", 1); break;
    case "sentence_id": set(n.sentences[0], "id", "一"); break;
    case "no_items": del(n, "items"); break;
    case "item_no_sentences": del(n.items[0], "sentences"); break;
    case "item_id": set(n.items[0], "id", "item1"); break;
    case "text_string": set(n, "text", "図の中の文字"); break;
    case "no_text": del(n, "text"); break;
    case "no_cells": del(n, "cells"); break;
    case "cell_row_negative": set(n.cells[0], "row", -1); break;
    case "cell_col_negative": set(n.cells[0], "col", -1); break;
    case "cell_row_span_0": set(n.cells[0], "row_span", 0); break;
    case "cell_col_span_0": set(n.cells[0], "col_span", 0); break;
    case "cell_no_text": del(n.cells[0], "text"); break;
    default: throw new Error(how);
  }
  return name;
}

const format = (data) => JSON.stringify(data, null, 1) + "\n";

/** 見本の相対パス（examples/invalid/ から）→ ファイルの中身 */
export function buildInvalid() {
  const out = {};
  for (const how of INDEX_BREAKS) {
    const { index } = loadBase();
    mutateIndex(index, how);
    out[`index/${fileNameOf(how)}`] = format(index);
  }
  for (const how of PART_BREAKS) {
    const { parts } = loadBase();
    const name = mutatePart(parts, how);
    out[`part/${fileNameOf(how)}`] = format(parts[name]);
  }
  return out;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  rmSync(INVALID_DIR, { recursive: true, force: true });
  const files = buildInvalid();
  for (const [path, text] of Object.entries(files)) {
    const url = new URL(path, INVALID_DIR);
    mkdirSync(new URL("./", url), { recursive: true });
    writeFileSync(url, text);
  }
  console.log(`examples/invalid/ に ${Object.keys(files).length} ファイルを書きました`);
}
