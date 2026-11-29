# Hefti

書籍の構造化 JSON（`structure/<版>/`）の形式を定める JSON Schema（draft 2020-12）です。
npm パッケージ `@yanqirenshi/hefti` として配ります。

この形式は、本を構造化するプログラム（スキャンした本を OCR するものなど）と、それを読む・編集する後工程のプログラムが、共通して使います。
形式の定義だけを独立させてあるので、どの言語・どの道具からも同じスキーマで確かめられます。

## 形式

`structure/<版>/` は、1 冊の本を「セクション（入れ子）→ パラグラフ → センテンス」で持ち、セクション単位のファイルに分けたフォルダです。
`structure/` の下には版が並びます（元のデータから作る原本の `original`、それを編集した版など）。
どの版も、同じ形式を使います。
各要素に ID と元ページへの参照（`source`）があり、文章のチェックや校正を ID で指して行えます。

この形式を使うリポジトリは、次のとおりです。

| リポジトリ | 役割 |
|---|---|
| [Tyggja](https://github.com/yanqirenshi/Tyggja) | 原本（`structure/original/`）を作る |
| Melta | 原本を元に、校正・編集した版（`structure/<別の名前>/`）を作る |
| Frasoga | 版を表示・出版する |
| Bokasafn | 版を読む |

### フォルダの形

```
structure/<版>/
  index.json          全体の情報と目次
  001_front.json      最初の見出しより前の本文（あるときだけ）
  002_s1.json         読み順の連番 + セクション ID
  014_s10.1.1.json
```

校正・編集のエージェントが、1 ファイルずつ読んで別の版を作れる大きさに分けてあります（64 ページの本で 70 ファイルほど）。
ファイル名は、読み順の 3 桁の連番とセクション ID です。

### index.json

```json
{
  "version": 2,
  "title": "本のタイトル",
  "source": { "book": "book.json", "sha256": "…" },
  "split_chars": 12000,
  "pages": [ { "id": "p006_1", "status": "ok", "decorations": [ { "type": "header", "text": "柱の文字" } ] } ],
  "files": [ { "file": "001_front.json", "id": null, "chars": 372, "json_chars": 2210 }, { "file": "002_s1.json", "id": "s1", "chars": 1012, "json_chars": 5873 } ],
  "toc": [
    { "id": "s10", "level": 1, "title": "2 …", "file": "014_s10.json",
      "children": [ { "id": "s10.1", "level": 2, "title": "2.1 …", "file": "015_s10.1.json", "children": [] } ] }
  ]
}
```

- `source.sha256`：原本の元になったデータ（`source.book` のファイル）のハッシュです。`source.book` は原本を作る道具が決める名前です（Tyggja は `book.json`）。
- `split_chars`：分けるときに使った上限（1 ファイルの JSON の文字数）です。
- `pages`：元のデータの区切りの一覧です。スキャンした本では白紙を除いたページで、柱・ノンブル（header / footer / index）は本文に入れず、`pages[].decorations` に残します。ページを持たない元データでは、原本を作る道具が区切りを決め、`status` を `ok`、`decorations` を空の配列にします。
  `status` は `ok` または `ocr_failed` です。`ocr_failed` は、スキャンした本で、縮小してやり直しても OCR できなかったページです。
- `files`：ファイルの一覧で、読み順です。`id` はファイルの先頭のセクションの ID（001_front.json は `null`）、`chars` は本文の文字数（空白を除く）、`json_chars` はそのファイルの JSON の文字数です。
- `toc`：すべてのセクションの木です。`file` は、そのセクションの見出しが入っているファイルです（分けられずに親のファイルに入っているセクションは、親と同じファイル名）。

### 分けたファイル

```json
{
  "version": 2,
  "file": "015_s10.1.json",
  "id": "s10.1",
  "ancestors": [ { "id": "s10", "level": 1, "title": "2 …" } ],
  "body": [
    { "type": "section", "id": "s10.1", "level": 2, "title": "2.1 …", "source": ["p021_1#1"],
      "children": [
        { "type": "paragraph", "id": "p120", "source": ["p021_1#2"], "sentences": [ { "id": "p120.1", "text": "…。" } ] },
        { "type": "list", "id": "l1", "source": ["p007_1#3"],
          "items": [ { "id": "l1.1", "source": ["p007_1#3"], "sentences": [ { "id": "l1.1.1", "text": "…" } ] } ] },
        { "type": "figure", "id": "f1", "src": "figures/p007_1_0.png", "text": ["図の中の文字"], "source": ["p007_1#5"] },
        { "type": "caption", "id": "c1", "text": "…", "source": ["p007_1#6"] },
        { "type": "table", "id": "t1", "n_row": 2, "n_col": 2, "cells": [ { "row": 0, "col": 0, "row_span": 1, "col_span": 1, "text": "…" } ], "source": ["p007_1#7"] },
        { "type": "section_ref", "id": "s10.1.1", "level": 3, "title": "2.1.1 …", "file": "016_s10.1.1.json" }
      ] }
  ]
}
```

- `id` は、そのファイルの先頭のセクションの ID です。`ancestors` は、そのセクションより上の見出し（外側から順）です。
- `body` の要素は、`section`・`paragraph`・`list`・`figure`・`caption`・`table` です（`list` の項目は `items`、表のセルは `cells`）。
- `section_ref`：子セクションが別のファイルに分けてあることを示す印です。`file` の先のファイルの `body` の先頭が、その子セクションです。
- `001_front.json` は `id` が `null`、`ancestors` が空で、`body` に本文の要素が直接並びます。
- `figures` の画像：`figure` の `src`（例: `figures/p008_1_0.png`）は、`<出力フォルダ>` からの相対パスです。`structure/original/` から見ると `../../figures/p008_1_0.png` になります。
- `source`：`<ページID>#<ブロック番号>`。ページ ID は index.json の `pages[].id`、ブロック番号はそのページの中で元のデータの何番目のまとまりか（0 から）です。数え方は原本を作る道具が決めます（Tyggja は、book.json のそのページの `blocks` の位置）。元のデータのどこから来たかを辿れます。ページをまたぐ段落は複数になります。
- パラグラフに `text` はありません。センテンスが唯一の正本で、HTML などにするときはセンテンスを連結して段落にします。
- センテンスの `text` を連結すると、元の段落になります（区切りの後ろの改行や空白は、前のセンテンスの末尾に含めます）。
- ID は出現順の連番です（`s1` / `s1.1` / `p12` / `p12.3` / `l1.1.1` / `f1` / `t1` / `c1`）。ID は原本を作り直すと変わります。

### JSON の書き方

エージェントが読むので、行数を抑えています。
センテンス 1 つ、表のセル 1 つ、`source` の配列は、それぞれ 1 行に書きます。短い入れ子（目次の項目など）も 1 行です。それ以外は字下げします。
手で直すときも、この書き方でなくてかまいません（JSON として読めればよい）。

### 版（edition）

`structure/` の下には、原本の `original` と、`original` を元に直した版（`01_ocr-fix` など）が並びます。
直した版は、元の版と同じ形式で、次の情報が加わります（どれも省略可。`original` の形のデータは、そのまま通ります）。

```
structure/
  original/        原本（edition を持たない）
  01_ocr-fix/      original を元に直した版。index.json に edition がある
  02_ocr-fix/      01_ocr-fix を元に直した版
```

**index.json の `edition`**

| プロパティ | 内容 |
|---|---|
| `name` | 版の名前。フォルダの名前と同じ |
| `base` | 元にした版の名前（例: `original`） |
| `editor` | 版を作った作業の名前。英小文字・数字・ハイフン |
| `created_at` | 版を作った日時（タイムゾーンつき。例: `2026-11-24T16:36:59+09:00`） |
| `retired_ids` | 元の版にあって、この版では消した要素の ID（無ければ空） |
| `retired_notes` | 消した理由（省略可）。キーは `retired_ids` にある ID、値は理由の文 |

**要素の `origin`・`note`・`notes`**

直した要素には、元の版のどこから来たかを `origin` に残します。
付く要素は、センテンス・図表の説明（`caption`）・表のセル・図です（セクション・パラグラフ・リスト・リストの項目・表そのものには付きません）。

```json
{ "id": "p1.1", "text": "まえおきの段落です。",
  "origin": { "edition": "original", "ids": ["p1.1"], "text": "まえおきの段落。" }, "note": "文末を直した" }
```

- `origin.edition`：元の版の名前。`origin.ids`：元の要素の ID。`origin.text`：元の本文（省略可）。
- 足した文は、`ids` が空で `text` が無い。分けた文は、どれも元の文と同じ `origin` を持つ。
- 表のセルの `origin.ids` は、表の ID。
- 図の `origin.text` は、図の `text` と同じ、文字列の配列。
- `note`：直した理由（空の文字列でもよい）。`origin` があるときだけ付く。
- 図の `notes`：図の中の文字ごとの理由。キーは `text` の何番目か（0 から）で、`origin` があるときだけ付く。

### スキーマ

形式は、JSON Schema（draft 2020-12）で定めてあります。

| ファイル | 検証するもの |
|---|---|
| `schema/structure-index.schema.json` | `structure/<版>/index.json`（全体の情報・ページの情報・ファイルの一覧・目次） |
| `schema/structure-part.schema.json` | 分けたファイル（`001_front.json`、`002_s1.json` など）。要素（section / section_ref / paragraph / list / figure / caption / table / sentence / source）の定義は、このファイルの `$defs` にまとめてある |

- どちらも 1 ファイルだけで検証できます（別ファイルへの `$ref` は使っていません）。
- 各プロパティに日本語の `description` があります。スキーマだけ読んでも意味が分かります。
- 知らないプロパティは許します。後工程が要素に情報を足して別の JSON にできるようにするためです。
- ID の形（`s1.2`・`p12`・`p12.3`・`l1.2.3`・`f1`・`t1`・`c1`）と `source`（`ページID#ブロック番号`）は、`pattern` で締めてあります。

### スキーマでは確かめられないこと

次のことは、読み込む側のプログラムが確かめます。

- `index.json` の `files` にあるファイルが無い
- `section_ref` の先が無い、先の中身と合わない、2 か所から参照されている
- どのファイルからも辿れないファイルがある
- ID が `structure/<版>/` 全体で重複している

版（edition）については、次のことも、読み込む側のプログラムが確かめます。

- `edition.name` がフォルダの名前と同じ
- `original` は `edition` を持たず、ほかの版は持つ
- `retired_ids` の ID が、その版に残っていない
- `retired_notes` のキーが、`retired_ids` にある ID
- 図の `notes` のキーが、図の `text` の範囲内
- `origin.edition` が `edition.base` と同じ
- 表のセルの `origin.ids` が、表の ID
- 版から次の版を作ると、`origin`・`note`・`notes` は消え、`retired_ids` は引き継ぎ、`retired_notes` は引き継がない

### 版を編集するときの ID の約束

original を元に版（`structure/<別の名前>/`）を作る後工程（Melta など）が、守る約束です。ID が動くと、指摘と本文の対応が取れなくなります。

1. ID は原本を作ったときに決まる名前で、位置を表す番号ではない。版を編集して文を足したり消したりしても、他の要素の ID は振り直さない。
2. 文を分けたり足したりするときは、そのパラグラフでまだ使っていない番号を付ける（p12 に 3 文あれば、足す文は p12.4）。並び順は配列の順で決まり、ID の大小は関係ない。
3. 消した ID は使い回さない。
4. 後工程は ID の形や順序に頼らない（ID は名前で、位置を表す番号ではない）。

## 版番号

パッケージの版番号のメジャーは、データ形式の版（JSON の `version`）と同じです。
いまの形式は `version: 2` なので、`2.x.y` が対応します。
形式を壊す変更をしたときは、`version` とメジャーを一緒に上げます。
メジャーはデータ形式の版です。型（`types.d.ts`）だけの変更は、マイナーで扱います。

## 使い方（npm）

```sh
npm install @yanqirenshi/hefti
npm install ajv   # 検証に使う場合（Hefti 自体は実行時の依存を持ちません）
```

スキーマを JS のオブジェクトとして読めます。
Node でも、Next.js などのバンドラーでも、同じように読めます。

```js
import Ajv2020 from "ajv/dist/2020.js";
import { structureIndexSchema, structurePartSchema } from "@yanqirenshi/hefti";

const ajv = new Ajv2020();
const validateIndex = ajv.compile(structureIndexSchema);
const validatePart = ajv.compile(structurePartSchema);

if (!validateIndex(index)) console.error(validateIndex.errors);
```

JSON ファイルのまま読むこともできます。

```js
import index from "@yanqirenshi/hefti/schema/structure-index.schema.json" with { type: "json" };
```

> 補足：ajv の `strict: true`（`strictTypes` を含む）では、`structure-part.schema.json` の `then` の中の `maxItems` に「`type` が無い」と警告されます。
> 検証の結果は変わらないので、`new Ajv2020({ strictTypes: false })` にするか、既定の設定で使ってください。

## TypeScript の型

スキーマから生成した型（`types.d.ts`）を、パッケージに入れています。
型は `import type` で読めます。

```ts
import type { StructureIndex, StructurePart, BodyNode } from "@yanqirenshi/hefti";
```

主な型は、次のとおりです。

| 型 | 内容 |
|---|---|
| `StructureIndex` | `index.json`。`pages`（`PageInfo`）・`files`（`FileEntry`）・`toc`（`TocNode`）を持つ |
| `StructurePart` | 分けたファイル。`FrontPart`（`id` が `null`、`body` は本文の要素）か `SectionPart`（`body` はセクション 1 つ） |
| `BodyNode` | セクションの `children` に入る要素。`Section`・`SectionRef`・`Paragraph`・`List`・`Figure`・`Caption`・`Table` の共用体 |
| `FrontNode` | `001_front.json` の `body` に入る要素（`BodyNode` からセクションと `SectionRef` を除いたもの） |
| `Edition` | `index.json` の `edition`（省略可） |
| `Origin` / `FigureOrigin` | センテンス・`Caption`・`Cell` の `origin`（本文は文字列）と、`Figure` の `origin`（本文は文字列の配列）。どれも省略可 |

要素は `type` で絞り込めます（判別共用体）。
`default` で `never` になるので、種類が増えたときに型検査で気づけます。

```ts
function text(node: BodyNode): string {
  switch (node.type) {
    case "section":     return node.title;
    case "section_ref": return node.title;
    case "paragraph":   return node.sentences.map((s) => s.text).join("");
    case "list":        return node.items.map((i) => i.sentences.map((s) => s.text).join("")).join("
");
    case "figure":      return node.text.join("");
    case "caption":     return node.text;
    case "table":       return node.cells.map((c) => c.text).join("	");
    default: {
      const unreachable: never = node;
      return unreachable;
    }
  }
}

function elements(part: StructurePart) {
  return part.id === null ? part.body : part.body[0].children; // FrontPart か SectionPart かで決まる
}
```

- 知らないプロパティは許す形式なので、どの型にも `[k: string]: unknown` が付いています。後工程が項目を足した JSON も、同じ型で扱えます。
- 件数（`minItems` / `maxItems`）は型に出ません。`source` は `string[]` です。件数はスキーマの検証で確かめてください。
- 型で表せない約束があります。ID の書式（`pattern`）、`sha256` の書式、`minimum` などです。たとえば `SectionId` は `string` で、`"s1.2"` も `"abc"` も型検査を通ります。
  これらは型検査では見つからず、スキーマの検証でだけ見つかります。
  外から受け取ったデータ（ファイルや通信で読んだ JSON）は、型を付けるだけでなく、スキーマで検証してください。
- 版（`edition`）の約束にも、型で表せないものがあります。
  - `note` や `notes` があれば `origin` が要る約束（`dependentRequired`）。型の上では、`note` と `origin` を別々に省略できます。
  - 図の `notes` のキーの書式（`propertyNames`）、`retired_ids` の重複不可（`uniqueItems`）、`name`・`base` の空文字不可（`minLength`）。
  - これらは、スキーマの検証で確かめてください。
  - `created_at` の `pattern` は桁の形だけを見ています。13 月のようなありえない日時は拒否しません。日時として正しいかは、読む側で確かめてください。
- 日本語の `description` は、JSDoc として残してあります。

## 使い方（npm を使わない言語）

Python や Rust など、npm を使わない言語では、レジストリの tarball から `schema/` を取り出して使います。
`<版>` には、取り込みたいパッケージの版（例: `2.0.0`）を入れます。

```sh
curl -fsSL https://registry.npmjs.org/@yanqirenshi/hefti/-/hefti-<版>.tgz -o hefti.tgz
tar -xzf hefti.tgz package/schema package/examples
```

`package/schema/` に、スキーマ 2 件が入っています。
自分のリポジトリにコピーし、取り込んだ版を記録しておくと、あとで同期を確かめられます。
取り込んだファイルは、Hefti のコピーです。直接編集しないでください。

Python（`jsonschema`）での検証の例：

```python
import json
from pathlib import Path
from jsonschema import Draft202012Validator

def validator(name):
    return Draft202012Validator(json.loads(Path(f"schema/{name}.schema.json").read_text(encoding="utf-8")))

index, part = validator("structure-index"), validator("structure-part")
for f in sorted(Path("out/structure/original").glob("*.json")):
    v = index if f.name == "index.json" else part
    for e in v.iter_errors(json.loads(f.read_text(encoding="utf-8"))):
        print(f.name, "/".join(map(str, e.absolute_path)), e.message)
```

Rust では、`include_str!` でスキーマをバイナリに埋め込み、`jsonschema` クレートなどで検証できます。

## 見本

`examples/valid/<本の名前>/` に、正しい見本があります（`index.json` と分けたファイル）。
見本全体で、すべての種類の要素（section / section_ref / paragraph / list / figure / caption / table）を含みます。
パッケージにも入っているので、ほかの言語の実装が、同じ見本でテストできます。

| フォルダ | 内容 |
|---|---|
| `rich_book` | 柱・ノンブル・索引、白紙のページ、OCR 失敗、図・表・箇条書き・図表の説明を含む（最上位のセクションごとに 3 ファイル） |
| `rich_split_book` | `rich_book` と同じ本を小さく分けたもの（`section_ref` を含む） |
| `sized_book` | 上限を 1 文字にして、セクションごとに分けたもの（`section_ref` を含む） |
| `no_heading_book` | 見出しが無い本（`id` が `null` のファイルだけ） |
| `empty_book` | 中身が空の本 |
| `big_table_book` | 大きな表を含む本（`section_ref` を含む） |
| `deep_book` | 見出しが 7 段まで入れ子になる本 |
| `merged_table_book` | 結合セル（`row_span` / `col_span`）を含む表 |

`examples/editions/<本の名前>/` には、版の見本があります。
`rich_book` の下に、`original/`（`examples/valid/rich_book` と同じ中身）と、original から作った `01_sample/`、さらにそこから作った `02_sample/` が並びます。
版は、Melta で実際に作ったものです（手で書いていません）。
センテンスの書き換え・足す・分ける・消す（理由あり・なし）、表のセル、図の文字、図表の説明の直しを含み、`02_sample` には、元の版が `01_sample` になる `origin` があります。

`examples/invalid/` には、スキーマに通らない見本があります。
`sized_book` を 1 か所だけ壊したもので、1 ファイルに違反が 1 つです。
ファイル名が違反の内容を表します。

| フォルダ | 検証に使うスキーマ | ファイル名 |
|---|---|---|
| `index/` | `structure-index.schema.json` | `<違反>.json`（例: `no_sha256.json`、`toc_level_0.json`） |
| `part/` | `structure-part.schema.json` | `<要素の種類>--<違反>.json`（例: `paragraph--no_sentences.json`）。ファイル全体の違反は `file_<違反>.json` |

ほかの言語の実装では、`examples/valid/` と `examples/editions/` がすべて通り、`examples/invalid/` がすべて拒否されることを確かめてください。

## 開発

```sh
npm install
npm test                          # スキーマ自体・見本・index.js のテスト（test/）
node scripts/build-index.mjs      # schema/ から index.js を作り直す
node scripts/build-types.mjs      # schema/ から types.d.ts を作り直す（npm run build は両方）
node scripts/build-invalid.mjs    # examples/valid/sized_book から examples/invalid/ を作り直す
```

`index.js` と `types.d.ts` も、生成したものをコミットしています。
スキーマを直したときは、`npm run build` で作り直してください。
`types.d.ts` は、`json-schema-to-typescript` と `typescript` の版を固定して作るので、同じスキーマからは同じ内容になります。

`examples/invalid/` は生成したものをコミットしています。
壊し方を変えるときは `scripts/build-invalid.mjs` を直して作り直してください（作り直し忘れは `npm test` が見つけます）。

`examples/editions/` を作り直すときは、Melta で版を作ります（`<出力フォルダ>/structure/original/` に `examples/valid/rich_book` を写しておく）。

```sh
melta new <出力フォルダ> --from original --editor sample                  # → 01_sample
melta set-text <出力フォルダ> 01_sample p1.1 --text "まえおきの段落です。" --note "文末を直した"
melta set-text <出力フォルダ> 01_sample p2.1 --text "章のはじめの段落。"
melta insert   <出力フォルダ> 01_sample --after p2.1 --text "足した文。" --note "説明を足した"
melta split    <出力フォルダ> 01_sample p3.1 --text "彼は「行こう。" --text "もう時間だ。」と言った。" --note "文を分けた"
melta delete   <出力フォルダ> 01_sample p3.2 --note "重複のため消した"
melta delete   <出力フォルダ> 01_sample p2.3
melta set-text <出力フォルダ> 01_sample t1 --cell 0,0 --text "見出しＡ" --note "全角に直した"
melta set-text <出力フォルダ> 01_sample f1 --index 0 --text "図の中の文字列" --note "欠けを補った"
melta set-text <出力フォルダ> 01_sample c1 --text "図1 テストの図（改）" --note "キャプションを直した"
melta new <出力フォルダ> --from 01_sample --editor sample                 # → 02_sample
melta set-text <出力フォルダ> 02_sample p1.1 --text "まえおきの段落です。再び直した。" --note "01 の文を直した"
melta check <出力フォルダ> 02_sample
```

できた `structure/original`・`01_sample`・`02_sample` を `examples/editions/rich_book/` に写します（改行は LF。`created_at` は作ったときの値のままでよい）。

## ライセンス

MIT
