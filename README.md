# Hefti

書籍の構造化 JSON（`structure/<版>/`）の形式を定める JSON Schema（draft 2020-12）です。
npm パッケージ `@yanqirenshi/hefti` として配ります。

この形式は、本を OCR して構造化するプログラムと、それを読む・編集する後工程のプログラムが、共通して使います。
形式の定義だけを独立させてあるので、どの言語・どの道具からも同じスキーマで確かめられます。

## 形式

`structure/<版>/` は、1 冊の本を「セクション（入れ子）→ パラグラフ → センテンス」で持つフォルダです。
`structure/` の下には版が並びます（OCR の結果から作る原本の `original`、それを編集した版など）。
どの版も、同じ形式を使います。

| ファイル | 検証するもの |
|---|---|
| `schema/structure-index.schema.json` | `structure/<版>/index.json`（全体の情報・ページの情報・ファイルの一覧・目次） |
| `schema/structure-part.schema.json` | 分けたファイル（`001_front.json`、`002_s1.json` など）。要素（section / section_ref / paragraph / list / figure / caption / table / sentence / source）の定義は、このファイルの `$defs` にまとめてある |

- どちらも 1 ファイルだけで検証できます（別ファイルへの `$ref` は使っていません）。
- 各プロパティに日本語の `description` があります。スキーマだけ読んでも意味が分かります。
- 知らないプロパティは許します。後工程が要素に情報を足して別の JSON にできるようにするためです。
- ID の形（`s1.2`・`p12`・`p12.3`・`l1.2.3`・`f1`・`t1`・`c1`）と `source`（`ページID#ブロック番号`）は、`pattern` で締めてあります。
- **スキーマでは確かめられないこと**：ID が `structure/<版>/` 全体で重複しない、`section_ref` の先のファイルがある、`index.json` の `files` と実際のファイルが合う、など。これらは、読み込む側のプログラムが確かめます。

## 版番号

パッケージの版番号のメジャーは、データ形式の版（JSON の `version`）と同じです。
いまの形式は `version: 2` なので、`2.x.y` が対応します。
形式を壊す変更をしたときは、`version` とメジャーを一緒に上げます。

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

`examples/invalid/` には、スキーマに通らない見本があります。
`sized_book` を 1 か所だけ壊したもので、1 ファイルに違反が 1 つです。
ファイル名が違反の内容を表します。

| フォルダ | 検証に使うスキーマ | ファイル名 |
|---|---|---|
| `index/` | `structure-index.schema.json` | `<違反>.json`（例: `no_sha256.json`、`toc_level_0.json`） |
| `part/` | `structure-part.schema.json` | `<要素の種類>--<違反>.json`（例: `paragraph--no_sentences.json`）。ファイル全体の違反は `file_<違反>.json` |

ほかの言語の実装では、`examples/valid/` がすべて通り、`examples/invalid/` がすべて拒否されることを確かめてください。

## 開発

```sh
npm install
npm test                          # スキーマ自体・見本・index.js のテスト（test/）
node scripts/build-index.mjs      # schema/ から index.js を作り直す
node scripts/build-invalid.mjs    # examples/valid/sized_book から examples/invalid/ を作り直す
```

`examples/invalid/` は生成したものをコミットしています。
壊し方を変えるときは `scripts/build-invalid.mjs` を直して作り直してください（作り直し忘れは `npm test` が見つけます）。

## ライセンス

MIT
