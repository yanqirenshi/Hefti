// schema/*.json から types.d.ts を作り直す。
// スキーマの写しをメモリ上で書き換えて（型の名前を付ける・body の型を決める）から、
// json-schema-to-typescript で生成する。schema/*.json のファイル自体は変えない。
import { readFileSync, writeFileSync } from "node:fs";
import { compile } from "json-schema-to-typescript";

const root = new URL("../", import.meta.url);
const load = (file) => JSON.parse(readFileSync(new URL(file, root), "utf8"));

const options = {
  bannerComment: "",
  additionalProperties: true, // 知らないプロパティは許す（[k: string]: unknown）
  unreachableDefinitions: true,
  ignoreMinAndMaxItems: true, // 件数は型に出さない（スキーマの検証に任せる）
  strictIndexSignatures: false,
};

// ---- structure-index ----
const index = load("schema/structure-index.schema.json");
index.title = "StructureIndex";
index.properties.pages.items.title = "PageInfo";
index.properties.pages.items.properties.decorations.items.title = "Decoration";
index.properties.files.items.title = "FileEntry";
index.$defs.tocNode.title = "TocNode";
index.$defs.sectionId.title = "SectionId";
index.$defs.edition.title = "Edition";

// ---- structure-part ----
const part = load("schema/structure-part.schema.json");
const defs = part.$defs;
defs.sectionId.title = "SectionId";
defs.origin.title = "Origin";
defs.figureOrigin.title = "FigureOrigin";
defs.source.title = "Source";
defs.sentence.title = "Sentence";
defs.section.title = "Section";
defs.section_ref.title = "SectionRef";
defs.paragraph.title = "Paragraph";
defs.list.title = "List";
defs.figure.title = "Figure";
defs.caption.title = "Caption";
defs.table.title = "Table";
defs.list.properties.items.items.title = "ListItem";
defs.table.properties.cells.items.title = "Cell";
defs.ancestor = part.properties.ancestors.items;
defs.ancestor.title = "Ancestor";
part.properties.ancestors.items = { $ref: "#/$defs/ancestor" };

// section の children に入る要素の共用体に名前を付ける
const bodyNode = defs.section.properties.children.items;
bodyNode.title = "BodyNode";
defs.bodyNode = bodyNode;
defs.section.properties.children.items = { $ref: "#/$defs/bodyNode" };

// 最初の見出しより前の本文に置ける要素
defs.frontNode.title = "FrontNode";

// body の中身は if/then/else で決まるので、生成用の写しでだけ、2 種類のファイルに分ける
//  - front（id が null）: body に本文の要素が直接並ぶ
//  - それ以外: body は先頭のセクション 1 つ
const common = { ...part.properties };
delete common.id;
delete common.body;
const partOf = (title, description, id, body) => ({
  title,
  description,
  type: "object",
  properties: { ...structuredClone(common), id, body },
  required: part.required,
  additionalProperties: true,
});
defs.frontPart = partOf(
  "FrontPart",
  "最初の見出しより前の本文のファイル（id が null）。body に本文の要素が直接並ぶ。",
  { type: "null", description: part.properties.id.description },
  { type: "array", description: "本文の要素（読み順）。セクションは含まない。", items: { $ref: "#/$defs/frontNode" } },
);
defs.sectionPart = partOf(
  "SectionPart",
  "セクションのファイル（id が null でない）。body は先頭のセクション 1 つ。",
  { $ref: "#/$defs/sectionId" },
  { type: "array", description: "先頭のセクション 1 つ。", items: { $ref: "#/$defs/section" } },
);
part.title = "StructurePart";
part.oneOf = [{ $ref: "#/$defs/frontPart" }, { $ref: "#/$defs/sectionPart" }];
for (const k of ["properties", "required", "if", "then", "else"]) delete part[k];
delete part.type;

let a = await compile(index, "StructureIndex", options);
let b = await compile(part, "StructurePart", options);

// 2 つのスキーマに同じ SectionId があるので、片方を除く
b = b.replace(/\/\*\*(?:(?!\*\/)[^])*\*\/\nexport type SectionId = string;?\n/, "");
let out = a + "\n" + b;

// 「referenced by」の定型コメントと、件数（@minItems）の注記を消す
out = out.replace(/\n[ ]*\*[ ]*\n[ ]*\* This (?:interface|type) was referenced by[^\n]*\n[ ]*\* via[^\n]*/g, "");
out = out.replace(/\n[ ]*\*[ ]*\n[ ]*\* @(?:min|max)Items \d+/g, "");

const header =
  "// このファイルは scripts/build-types.mjs が schema/*.json から作ります。直接編集しないでください。\n\n";
writeFileSync(new URL("types.d.ts", root), header + out.replace(/\n{3,}/g, "\n\n"));
