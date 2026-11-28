// 型検査用（test/types.test.mjs が tsc --strict にかける）。実行はしない。
// 要素は type で、分けたファイルは id === null で絞り込める。
import type {
  BodyNode,
  Caption,
  Figure,
  FrontNode,
  FrontPart,
  List,
  Paragraph,
  Section,
  SectionPart,
  SectionRef,
  StructurePart,
  Table,
} from "@yanqirenshi/hefti";

function assertNever(x: never): never {
  throw new Error(String(x));
}

export function describeNode(node: BodyNode): string {
  switch (node.type) {
    case "section": {
      const n: Section = node;
      return `${n.id} ${n.title} (${n.children.length})`;
    }
    case "section_ref": {
      const n: SectionRef = node;
      return `${n.id} → ${n.file}`;
    }
    case "paragraph": {
      const n: Paragraph = node;
      return n.sentences.map((s) => s.text).join("");
    }
    case "list": {
      const n: List = node;
      return n.items.map((i) => i.sentences.map((s) => s.text).join("")).join("\n");
    }
    case "figure": {
      const n: Figure = node;
      return n.text.join("") + (n.src ?? "");
    }
    case "caption": {
      const n: Caption = node;
      return n.text;
    }
    case "table": {
      const n: Table = node;
      return n.cells.map((c) => c.text).join("\t");
    }
    default:
      return assertNever(node);
  }
}

export function describeFrontNode(node: FrontNode): string {
  switch (node.type) {
    case "paragraph":
    case "list":
    case "figure":
    case "caption":
    case "table":
      return node.id;
    default:
      return assertNever(node);
  }
}

export function bodyOf(part: StructurePart): BodyNode[] {
  if (part.id === null) {
    const p: FrontPart = part;
    return p.body;
  }
  const p: SectionPart = part;
  const id: string = p.id;
  return p.body.length > 0 && p.body[0].id === id ? p.body : [];
}
