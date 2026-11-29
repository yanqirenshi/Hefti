// 型検査用（test/types.test.mjs が tsc --strict にかける）。実行はしない。
// 版（edition・origin・note / notes）の型（2.2.0）。
import type {
  Caption,
  Cell,
  Edition,
  Figure,
  FigureOrigin,
  Origin,
  Sentence,
  StructureIndex,
} from "@yanqirenshi/hefti";

// ---- 型の道具
type Equals<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;
type IsOptional<T, K extends keyof T> = {} extends Pick<T, K> ? true : false;
const yes = <T extends true>(): T => true as T;
const no = <T extends false>(): T => false as T;

// ---- 省略できる / できない
export const optional = [
  yes<IsOptional<StructureIndex, "edition">>(),
  yes<IsOptional<Edition, "retired_notes">>(),
  yes<IsOptional<Sentence, "origin">>(),
  yes<IsOptional<Sentence, "note">>(),
  yes<IsOptional<Caption, "origin">>(),
  yes<IsOptional<Caption, "note">>(),
  yes<IsOptional<Cell, "origin">>(),
  yes<IsOptional<Cell, "note">>(),
  yes<IsOptional<Figure, "origin">>(),
  yes<IsOptional<Figure, "notes">>(),
  yes<IsOptional<Origin, "text">>(),
  yes<IsOptional<FigureOrigin, "text">>(),
];
export const required = [
  no<IsOptional<Edition, "name">>(),
  no<IsOptional<Edition, "base">>(),
  no<IsOptional<Edition, "editor">>(),
  no<IsOptional<Edition, "created_at">>(),
  no<IsOptional<Edition, "retired_ids">>(),
  no<IsOptional<Origin, "edition">>(),
  no<IsOptional<Origin, "ids">>(),
  no<IsOptional<FigureOrigin, "edition">>(),
  no<IsOptional<FigureOrigin, "ids">>(),
];

// ---- 値の型
type Defined<T> = Exclude<T, undefined>;
export const types = [
  // 図の origin は FigureOrigin で text は文字列の配列、それ以外の origin は Origin で text は文字列
  yes<Equals<Defined<Figure["origin"]>, FigureOrigin>>(),
  yes<Equals<Defined<FigureOrigin["text"]>, string[]>>(),
  yes<Equals<Defined<Sentence["origin"]>, Origin>>(),
  yes<Equals<Defined<Caption["origin"]>, Origin>>(),
  yes<Equals<Defined<Cell["origin"]>, Origin>>(),
  yes<Equals<Defined<Origin["text"]>, string>>(),
  yes<Equals<Origin["ids"], string[]>>(),
  yes<Equals<Defined<StructureIndex["edition"]>, Edition>>(),
  yes<Equals<Edition["retired_ids"], string[]>>(),
  yes<Equals<Defined<Sentence["note"]>, string>>(),
  yes<Equals<Defined<Figure["notes"]>[string], string>>(),
  yes<Equals<Defined<Edition["retired_notes"]>[string], string>>(),
];

// ---- 代入できる
export const edition: Edition = { name: "01_fix", base: "original", editor: "ocr-fix", created_at: "2026-11-24T16:36:59+09:00", retired_ids: [] };
export const addedSentence: Sentence = { id: "p1.9", text: "足した文。", origin: { edition: "original", ids: [] }, note: "" };
export const figure: Figure = {
  type: "figure",
  id: "f1",
  src: null,
  text: ["図の中の文字"],
  source: ["p0001_0#8"],
  origin: { edition: "original", ids: ["f1"], text: ["図の中の文字"], x_note: 1 },
  notes: { 0: "欠けを補った" },
};

// ---- 拒否する（@ts-expect-error の次の 1 行がエラーにならなければ、tsc がエラーを出す）
declare const sentence: Sentence;
declare const fig: Figure;
// @ts-expect-error 図の origin の text が文字列
export const r1: Figure = { ...fig, origin: { edition: "original", ids: ["f1"], text: "図の中の文字" } };
// @ts-expect-error センテンスの origin の text が配列
export const r2: Sentence = { ...sentence, origin: { edition: "original", ids: ["p1.1"], text: ["元の文。"] } };
// @ts-expect-error origin に edition が無い
export const r3: Origin = { ids: [] };
// @ts-expect-error origin の ids が文字列
export const r4: Origin = { edition: "original", ids: "p1.1" };
// @ts-expect-error edition に name が無い
export const r5: Edition = { base: "original", editor: "ocr-fix", created_at: "2026-11-24T16:36:59+09:00", retired_ids: [] };
// @ts-expect-error retired_notes の値が数
export const r6: Edition = { ...edition, retired_notes: { "p2.3": 1 } };
// @ts-expect-error note が数
export const r7: Sentence = { ...sentence, note: 1 };
// @ts-expect-error 図の notes の値が数
export const r8: Figure = { ...fig, notes: { 0: 1 } };
