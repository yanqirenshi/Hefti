// 型検査用（test/types.test.mjs が tsc --strict にかける）。実行はしない。
// 型が拒否すべきものを拒否する。@ts-expect-error の次の行がエラーにならなければ、tsc がエラーを出す。
// （@ts-expect-error は次の 1 行にしか効かないので、1 件を 1 行に書く）
import type {
  BodyNode,
  Cell,
  Decoration,
  Figure,
  FrontPart,
  PageInfo,
  Paragraph,
  Section,
  SectionPart,
  StructureIndex,
  StructurePart,
  TocNode,
} from "@yanqirenshi/hefti";

declare const sentences: Paragraph["sentences"];
declare const index: StructureIndex;
declare const section: Section;
declare const paragraph: Paragraph;

// 要素の type が知らない値
// @ts-expect-error type が "chapter"
export const r1: BodyNode = { type: "chapter", id: "s1", level: 1, title: "章", source: ["p0001_0#0"], children: [] };

// 必須の項目の欠け
// @ts-expect-error paragraph に sentences が無い
export const r2: Paragraph = { type: "paragraph", id: "p1", source: ["p0001_0#0"] };
// @ts-expect-error section に children が無い
export const r3: Section = { type: "section", id: "s1", level: 1, title: "章", source: ["p0001_0#0"] };
// @ts-expect-error cell に text が無い
export const r4: Cell = { row: 0, col: 0, row_span: 1, col_span: 1 };
// @ts-expect-error toc に file が無い
export const r5: TocNode = { id: "s1", level: 1, title: "章", children: [] };

// 値の型の誤り
// @ts-expect-error figure の text が文字列（文字列の配列でないといけない）
export const r6: Figure = { type: "figure", id: "f1", src: null, text: "図の中の文字", source: ["p0001_0#0"] };
// @ts-expect-error source が文字列（文字列の配列でないといけない）
export const r7: Paragraph = { type: "paragraph", id: "p1", source: "p0001_0#0", sentences };
// @ts-expect-error level が文字列
export const r8: Section = { ...section, level: "1" };
// @ts-expect-error sentence の text が数
export const r9: Paragraph = { ...paragraph, sentences: [{ id: "p1.1", text: 1 }] };

// 列挙の外の値
// @ts-expect-error version が 1
export const r10: StructureIndex = { ...index, version: 1 };
// @ts-expect-error ページの status が "broken"
export const r11: PageInfo = { id: "p0001_0", status: "broken", decorations: [] };
// @ts-expect-error 柱の type が "body"
export const r12: Decoration = { type: "body", text: "柱" };

// front と section の取り違え
// @ts-expect-error front（id が null）の body にセクションは置けない
export const r13: FrontPart = { version: 2, file: "001_front.json", id: null, ancestors: [], body: [section] };
// @ts-expect-error section のファイルの id は null にできない
export const r14: SectionPart = { version: 2, file: "002_s1.json", id: null, ancestors: [], body: [section] };
// @ts-expect-error id が null で body がセクションのものは、StructurePart のどちらにも合わない
export const r15: StructurePart = { version: 2, file: "001_front.json", id: null, ancestors: [], body: [section] };
