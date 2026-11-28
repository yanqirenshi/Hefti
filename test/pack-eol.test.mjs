// npm publish は作業フォルダのファイルをそのまま詰める（git の eol=lf は効かない）。
// 公開するファイル（npm pack の一覧）に CR（CRLF の改行）が含まれないことを確かめる。
import { test } from "node:test";
import assert from "node:assert/strict";
import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { root } from "./helpers.mjs";

test("公開するファイルに CR が含まれない", () => {
  const out = execSync("npm pack --dry-run --json --ignore-scripts", { cwd: root, encoding: "utf8" });
  const files = JSON.parse(out)[0].files.map((f) => f.path);
  assert.ok(files.length > 0);
  const withCr = files.filter((f) => readFileSync(new URL(f, root)).includes(0x0d));
  assert.deepEqual(withCr, [], "CR を含むファイル。LF に直してください");
});
