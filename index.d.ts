/** JSON Schema (draft 2020-12) のオブジェクト。 */
export interface JsonSchema {
  $schema: string;
  $id: string;
  title: string;
  description: string;
  type: string;
  properties: Record<string, unknown>;
  required: string[];
  $defs: Record<string, unknown>;
  [keyword: string]: unknown;
}

/** structure/<版>/index.json のスキーマ（schema/structure-index.schema.json）。 */
export const structureIndexSchema: JsonSchema;

/** structure/<版>/ の分けたファイル（001_front.json、002_s1.json など）のスキーマ（schema/structure-part.schema.json）。 */
export const structurePartSchema: JsonSchema;

export type {
  Ancestor,
  BodyNode,
  Caption,
  Cell,
  Decoration,
  Edition,
  FileEntry,
  Figure,
  FigureOrigin,
  FrontNode,
  FrontPart,
  List,
  ListItem,
  Origin,
  PageInfo,
  Paragraph,
  Section,
  SectionId,
  SectionPart,
  SectionRef,
  Sentence,
  Source,
  StructureIndex,
  StructurePart,
  Table,
  TocNode,
} from "./types.d.ts";
