// schema/*.json から index.js を作り直す。
// index.js はスキーマを JS のオブジェクトとして埋め込む。
// fs や JSON の import 属性に頼らないので、Node でもバンドラー（Next.js など）でも同じように読める。
import { readFileSync, writeFileSync } from "node:fs";

const root = new URL("../", import.meta.url);
const schemas = [
  ["structureIndexSchema", "schema/structure-index.schema.json"],
  ["structurePartSchema", "schema/structure-part.schema.json"],
];

let out = "// このファイルは scripts/build-index.mjs が schema/*.json から作ります。直接編集しないでください。\n";
for (const [name, file] of schemas) {
  const json = JSON.stringify(JSON.parse(readFileSync(new URL(file, root), "utf8")), null, 2);
  out += `\n/** ${file} */\nexport const ${name} = ${json};\n`;
}
writeFileSync(new URL("index.js", root), out);
