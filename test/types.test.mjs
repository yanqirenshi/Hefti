// TypeScript の型（types.d.ts / index.d.ts）のテスト
// 1. 生成物が最新（scripts/build-types.mjs で作り直した結果と、コミットした types.d.ts が同じ）
// 2. types.d.ts と index.d.ts が tsc --strict で通る
// 3. examples/valid/ の全ファイルが StructureIndex / StructurePart に代入できる
// 4. 絞り込み（test-d/narrowing.ts）
// 5. 拒否すべきものを拒否する（test-d/rejects.ts の @ts-expect-error）
// 6. 知らないプロパティを足しても代入できる（test-d/unknown-properties.ts）
// 7. index.d.ts が再 export する型と、types.d.ts が export する型が一致する
// 8. types.d.ts に定型コメント（referenced by / @minItems）が残っていない
//
// tsc は TypeScript の API で、モジュール解決の設定ごとに 1 回だけ動かし、ファイルごとにエラーを見る。
// 見本から作る .ts と tsconfig 相当の設定は、一時フォルダにだけ置く（コミットしない）。
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";

const ROOT = fileURLToPath(new URL("../", import.meta.url));
const TYPES = path.join(ROOT, "types.d.ts");
const INDEX_DTS = path.join(ROOT, "index.d.ts");
const TEST_D = path.join(ROOT, "test-d");
const VALID = path.join(ROOT, "examples", "valid");

// 利用者の設定として多い 2 通り（Node の ESM と、バンドラー）
const SETTINGS = {
  nodenext: { module: ts.ModuleKind.NodeNext, moduleResolution: ts.ModuleResolutionKind.NodeNext },
  bundler: { module: ts.ModuleKind.ESNext, moduleResolution: ts.ModuleResolutionKind.Bundler },
};

const INVALID = path.join(ROOT, "examples", "invalid");

// examples/invalid/ のうち、型では拒否できないもの。
// どれも文字列の形（pattern）か数の範囲（minimum）の違反で、TypeScript の型には書けない（スキーマの検証に任せる）。
// これ以外の壊した見本は、型も拒否する。
const TYPE_CANNOT_EXPRESS = [
  "index/file_chars_negative.json", // minimum
  "index/file_name.json", // pattern
  "index/sha256_bad.json", // pattern
  "index/split_chars_0.json", // minimum
  "index/toc_id.json", // pattern
  "index/toc_level_0.json", // minimum
  "part/caption--id.json", // pattern
  "part/figure--id.json", // pattern
  "part/file_ancestor_level_0.json", // minimum
  "part/file_id.json", // pattern
  "part/list--id.json", // pattern
  "part/list--item_id.json", // pattern
  "part/paragraph--id.json", // pattern
  "part/paragraph--sentence_id.json", // pattern
  "part/paragraph--source_block_not_number.json", // pattern
  "part/section--id.json", // pattern
  "part/section--level_0.json", // minimum
  "part/section--source_no_hash.json", // pattern
  "part/section_ref--file_name.json", // pattern
  "part/section_ref--level_0.json", // minimum
  "part/table--cell_col_negative.json", // minimum
  "part/table--cell_col_span_0.json", // minimum
  "part/table--cell_row_negative.json", // minimum
  "part/table--cell_row_span_0.json", // minimum
  "part/table--id.json", // pattern
];

let tmp;
const exampleFiles = []; // [見本の相対パス, 生成した .ts]
const invalidFiles = []; // [examples/invalid/ からの相対パス, 生成した .ts]（別のプログラムで検査する）
const diagnostics = {}; // 設定 → (ファイル → エラーの一覧)

const slash = (p) => p.split(path.sep).join("/");

// 見本の JSON を、型を付けた変数に入れる .ts にする。
// 型を付けた変数に JSON のリテラルを入れると、type の値が string に広がらずに確かめられる。
function jsonToTs(jsonFile, type, out) {
  let rel = slash(path.relative(path.dirname(out), path.join(ROOT, "index.js")));
  if (!rel.startsWith(".")) rel = `./${rel}`;
  mkdirSync(path.dirname(out), { recursive: true });
  const json = readFileSync(jsonFile, "utf8").trim();
  writeFileSync(out, `import type { ${type} } from ${JSON.stringify(rel)};\nexport const data: ${type} = ${json};\n`);
  return out;
}

function writeExampleSources() {
  for (const book of readdirSync(VALID).sort()) {
    for (const f of readdirSync(path.join(VALID, book)).filter((f) => f.endsWith(".json")).sort()) {
      const type = f === "index.json" ? "StructureIndex" : "StructurePart";
      const out = jsonToTs(path.join(VALID, book, f), type, path.join(tmp, "valid", book, f.replace(/\.json$/, ".ts")));
      exampleFiles.push([`${book}/${f}`, out]);
    }
  }
  for (const sub of ["index", "part"]) {
    for (const f of readdirSync(path.join(INVALID, sub)).sort()) {
      const type = sub === "index" ? "StructureIndex" : "StructurePart";
      const out = jsonToTs(path.join(INVALID, sub, f), type, path.join(tmp, "invalid", sub, f.replace(/\.json$/, ".ts")));
      invalidFiles.push([`${sub}/${f}`, out]);
    }
  }
}

function typecheck(name, settings, files = [
  TYPES,
  INDEX_DTS,
  ...readdirSync(TEST_D).filter((f) => f.endsWith(".ts")).map((f) => path.join(TEST_D, f)),
  ...exampleFiles.map(([, f]) => f),
]) {
  const program = ts.createProgram(files, {
    strict: true,
    noEmit: true,
    target: ts.ScriptTarget.ES2022,
    lib: ["lib.es2022.d.ts"],
    types: [],
    skipLibCheck: false, // .d.ts 自体も検査する
    resolveJsonModule: false,
    ...settings,
  });
  const byFile = {};
  for (const d of ts.getPreEmitDiagnostics(program)) {
    const file = d.file ? path.resolve(d.file.fileName) : "(全体)";
    const where = d.file ? `:${d.file.getLineAndCharacterOfPosition(d.start).line + 1}` : "";
    (byFile[file] ??= []).push(`${slash(path.relative(ROOT, file))}${where} TS${d.code}: ${ts.flattenDiagnosticMessageText(d.messageText, "\n")}`);
  }
  diagnostics[name] = byFile;
}

before(() => {
  tmp = mkdtempSync(path.join(tmpdir(), "hefti-types-"));
  // 見本から作る .ts を ESM として扱わせる
  writeFileSync(path.join(tmp, "package.json"), '{ "type": "module" }\n');
  writeExampleSources();
  for (const [name, settings] of Object.entries(SETTINGS)) typecheck(name, settings);
  typecheck("invalid", SETTINGS.nodenext, invalidFiles.map(([, f]) => f));
});

after(() => {
  if (tmp) rmSync(tmp, { recursive: true, force: true });
});

const errorsIn = (setting, file) => diagnostics[setting][path.resolve(file)] ?? [];

// ---- 1. 生成物が最新

test("types.d.ts が scripts/build-types.mjs の出力と 1 バイトも違わない（作り直し忘れが無い）", () => {
  const dir = mkdtempSync(path.join(tmpdir(), "hefti-build-"));
  try {
    execFileSync(process.execPath, ["--import", "./test/support/capture-write.mjs", "scripts/build-types.mjs"], {
      cwd: ROOT,
      env: { ...process.env, HEFTI_CAPTURE_DIR: dir },
      stdio: "pipe",
    });
    const built = readFileSync(path.join(dir, "types.d.ts"));
    assert.ok(built.equals(readFileSync(TYPES)), "types.d.ts が古い。node scripts/build-types.mjs で作り直す");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

// ---- 2〜6. 型検査

for (const setting of Object.keys(SETTINGS)) {
  test(`[${setting}] 型検査のエラーが、どのファイルにも無い（まとめ）`, () => {
    assert.deepEqual(Object.values(diagnostics[setting]).flat(), []);
  });

  for (const [label, file] of [
    ["types.d.ts", TYPES],
    ["index.d.ts", INDEX_DTS],
  ]) {
    test(`[${setting}] ${label} が tsc --strict で通る`, () => {
      assert.deepEqual(errorsIn(setting, file), []);
    });
  }

  test(`[${setting}] examples/valid/ の全ファイルが StructureIndex / StructurePart に代入できる`, () => {
    assert.ok(exampleFiles.length >= 35, String(exampleFiles.length));
    const errors = exampleFiles.flatMap(([name, f]) => errorsIn(setting, f).map((e) => `${name}: ${e}`));
    assert.deepEqual(errors, []);
  });

  test(`[${setting}] BodyNode は type で、StructurePart は id === null で絞り込める（test-d/narrowing.ts）`, () => {
    assert.deepEqual(errorsIn(setting, path.join(TEST_D, "narrowing.ts")), []);
  });

  test(`[${setting}] 型が拒否すべきものを拒否する（test-d/rejects.ts の @ts-expect-error がすべて効く）`, () => {
    assert.deepEqual(errorsIn(setting, path.join(TEST_D, "rejects.ts")), []);
  });

  test(`[${setting}] 知らないプロパティを足した要素も代入できる（test-d/unknown-properties.ts）`, () => {
    assert.deepEqual(errorsIn(setting, path.join(TEST_D, "unknown-properties.ts")), []);
  });
}

test("examples/invalid/ のうち、pattern と minimum の違反以外は、型も拒否する", () => {
  assert.ok(invalidFiles.length >= 69, String(invalidFiles.length));
  const accepted = invalidFiles.filter(([, f]) => errorsIn("invalid", f).length === 0).map(([n]) => n);
  // 一覧が増えたら型が弱くなった、減ったら型が強くなった（TYPE_CANNOT_EXPRESS を見直す）
  assert.deepEqual(accepted.sort(), [...TYPE_CANNOT_EXPRESS].sort());
});

test("test-d/rejects.ts の @ts-expect-error が 10 件以上ある（数え方が壊れていない）", () => {
  const n = readFileSync(path.join(TEST_D, "rejects.ts"), "utf8").match(/^\s*\/\/ @ts-expect-error/gm)?.length ?? 0;
  assert.ok(n >= 10, String(n));
});

// ---- 7. 再 export の漏れ

function exportedNames(file) {
  const program = ts.createProgram([file], { noEmit: true, types: [], ...SETTINGS.nodenext });
  const checker = program.getTypeChecker();
  const source = program.getSourceFile(file);
  return checker.getExportsOfModule(checker.getSymbolAtLocation(source)).map((s) => s.name);
}

test("index.d.ts が再 export する型と、types.d.ts が export する型が一致する", () => {
  const fromTypes = exportedNames(TYPES).sort();
  // index.d.ts が自分で宣言するもの（スキーマの値とその型）を除く
  const own = new Set(["JsonSchema", "structureIndexSchema", "structurePartSchema"]);
  const reexported = exportedNames(INDEX_DTS).filter((n) => !own.has(n)).sort();
  assert.ok(fromTypes.length > 0);
  assert.deepEqual(reexported, fromTypes);
});

// ---- 8. 定型コメント

test("types.d.ts に「referenced by」と @minItems / @maxItems の注記が残っていない", () => {
  const text = readFileSync(TYPES, "utf8");
  assert.equal(/referenced by/i.test(text), false, "referenced by が残っている");
  assert.equal(/@(min|max)Items/.test(text), false, "@minItems / @maxItems が残っている");
});
