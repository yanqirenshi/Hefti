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
