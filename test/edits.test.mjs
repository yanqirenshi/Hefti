// 5. 知らないプロパティを許す
// 6. 校正の約束に沿った編集（書き換え・追加・途中への追加・削除・全削除）の後も通る
// 元は examples/valid/sized_book（すべての種類の要素が入っている）
import { test } from "node:test";
import assert from "node:assert/strict";
import { errors, validateIndex, validatePart } from "./helpers.mjs";
import { first, loadBase, walk } from "../scripts/build-invalid.mjs";

function allSentences(data) {
  const out = [];
  for (const n of walk(data.body)) {
    out.push(...(n.sentences ?? []));
    for (const item of n.items ?? []) out.push(...item.sentences);
  }
  return out;
}

function assertPartsValid(parts) {
  for (const [name, data] of Object.entries(parts)) assert.deepEqual(errors(validatePart, data), [], name);
}

test("知らないプロパティを足しても通る", () => {
  const { index, parts } = loadBase();
  index.x_note = "後工程のメモ";
  index.files[0].x_note = 1;
  index.pages[0].x_note = 1;
  index.pages[0].decorations[0].x_note = 1;
  index.toc[0].x_note = 1;
  index.source.x_note = 1;
  assert.deepEqual(errors(validateIndex, index), []);
  for (const data of Object.values(parts)) {
    data.x_note = { checked: true };
    for (const a of data.ancestors) a.x_note = 1;
    for (const n of walk(data.body)) {
      n.x_note = ["指摘"];
      for (const s of n.sentences ?? []) s.x_note = "校正済み";
      for (const item of n.items ?? []) {
        item.x_note = 1;
        for (const s of item.sentences) s.x_note = 1;
      }
      for (const c of n.cells ?? []) c.x_note = 1;
    }
  }
  assertPartsValid(parts);
});

test("文を書き換えても通る", () => {
  const { parts } = loadBase();
  let count = 0;
  for (const data of Object.values(parts)) {
    for (const s of allSentences(data)) {
      s.text = "書き換えた文。";
      count++;
    }
  }
  assert.ok(count > 0);
  assertPartsValid(parts);
});

test("未使用の番号で文を足しても通る（段落と箇条書き）", () => {
  const { parts } = loadBase();
  const [, p] = first(parts, "paragraph");
  const last = Math.max(...p.sentences.map((s) => Number(s.id.split(".").at(-1))));
  p.sentences.push({ id: `${p.id}.${last + 1}`, text: "足した文。" });
  const [, lst] = first(parts, "list");
  const item = lst.items[0];
  item.sentences.push({ id: `${item.id}.${item.sentences.length + 1}`, text: "足した文。" });
  assertPartsValid(parts);
});

test("途中に、未使用の番号の文を差し込んでも通る（番号は並び順と一致しなくてよい）", () => {
  const { parts } = loadBase();
  const [name, p] = first(parts, "paragraph");
  p.sentences.unshift({ id: `${p.id}.99`, text: "差し込んだ文。" });
  assert.deepEqual(errors(validatePart, parts[name]), []);
});

test("文を消しても通る", () => {
  const { parts } = loadBase();
  const [name, p] = first(parts, "paragraph");
  p.sentences.shift();
  assert.deepEqual(errors(validatePart, parts[name]), []);
});

test("段落の文をすべて消しても通る（空の段落）", () => {
  const { parts } = loadBase();
  const [name, p] = first(parts, "paragraph");
  p.sentences = [];
  assert.deepEqual(errors(validatePart, parts[name]), []);
});
