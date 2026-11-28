// node --import で読み込む preload。
// scripts/build-*.mjs が書き出すファイルを、作業ツリーではなく HEFTI_CAPTURE_DIR の下へ書かせる。
// test/ から生成物が最新かを確かめるときに使う（作業ツリーを書き換えない）。
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { syncBuiltinESMExports } from "node:module";

// HEFTI_CAPTURE_DIR が無いときは何もしない（node --test がこのファイルを読み込んでも害が無いように）
const dir = process.env.HEFTI_CAPTURE_DIR;
if (dir) {
  const root = fileURLToPath(new URL("../../", import.meta.url));
  const original = fs.writeFileSync;
  fs.writeFileSync = (file, ...rest) => {
    const p = file instanceof URL ? fileURLToPath(file) : String(file);
    const rel = path.relative(root, path.resolve(p));
    if (rel.startsWith("..") || path.isAbsolute(rel)) throw new Error(`リポジトリの外への書き込み: ${p}`);
    const to = path.join(dir, rel);
    fs.mkdirSync(path.dirname(to), { recursive: true });
    return original(to, ...rest);
  };
  // import { writeFileSync } from "node:fs" で読んだ名前にも、差し替えを反映する
  syncBuiltinESMExports();
}
