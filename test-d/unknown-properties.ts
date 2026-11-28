// 型検査用（test/types.test.mjs が tsc --strict にかける）。実行はしない。
// 知らないプロパティ（後工程が足す情報）を足した要素も、型に代入できる。
import type { BodyNode, StructureIndex, StructurePart } from "@yanqirenshi/hefti";

export const index: StructureIndex = {
  version: 2,
  title: "本",
  source: { book: "book.json", sha256: "0".repeat(64), x_note: 1 },
  split_chars: 12000,
  pages: [{ id: "p0001_0", status: "ok", decorations: [{ type: "header", text: "柱", x_note: 1 }], x_note: 1 }],
  files: [{ file: "001_s1.json", id: "s1", chars: 10, json_chars: 100, x_note: 1 }],
  toc: [{ id: "s1", level: 1, title: "第1章", file: "001_s1.json", children: [], x_note: 1 }],
  x_note: "後工程のメモ",
};

export const part: StructurePart = {
  version: 2,
  file: "001_s1.json",
  id: "s1",
  ancestors: [],
  x_note: { checked: true },
  body: [
    {
      type: "section",
      id: "s1",
      level: 1,
      title: "第1章",
      source: ["p0001_0#0"],
      x_note: ["指摘"],
      children: [
        {
          type: "paragraph",
          id: "p1",
          source: ["p0001_0#1"],
          sentences: [{ id: "p1.1", text: "文。", x_note: "校正済み" }],
          x_note: 1,
        },
        {
          type: "list",
          id: "l1",
          source: ["p0001_0#2"],
          items: [{ id: "l1.1", source: ["p0001_0#2"], sentences: [{ id: "l1.1.1", text: "項目。", x_note: 1 }], x_note: 1 }],
          x_note: 1,
        },
        { type: "figure", id: "f1", src: null, text: [], source: ["p0001_0#3"], x_note: 1 },
        { type: "caption", id: "c1", text: "図 1", source: ["p0001_0#4"], x_note: 1 },
        {
          type: "table",
          id: "t1",
          n_row: 1,
          n_col: 1,
          cells: [{ row: 0, col: 0, row_span: 1, col_span: 1, text: "値", x_note: 1 }],
          source: ["p0001_0#5"],
          x_note: 1,
        },
        { type: "section_ref", id: "s1.1", level: 2, title: "1.1", file: "002_s1.1.json", x_note: 1 },
      ],
    },
  ],
};

// 知らないプロパティがあっても、type での絞り込みは効く
export function noteOf(node: BodyNode): unknown {
  return node.type === "paragraph" ? node.sentences[0]?.x_note : node.x_note;
}
