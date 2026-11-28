// テストで共通に使うもの（このファイル自体にテストは無い）
import { readFileSync } from "node:fs";
import Ajv2020 from "ajv/dist/2020.js";

export const root = new URL("../", import.meta.url);
export const INDEX_SCHEMA_FILE = "schema/structure-index.schema.json";
export const PART_SCHEMA_FILE = "schema/structure-part.schema.json";

export const readJson = (url) => JSON.parse(readFileSync(url, "utf8"));
export const loadSchema = (file) => readJson(new URL(file, root));

// strictTypes は false にする。structure-part の then の中の maxItems に type が無く、
// strictTypes: true だと compile が失敗するため（スキーマは Tyggja から変えない約束なので直さない）。
export function newAjv() {
  return new Ajv2020({ strict: true, strictTypes: false, allErrors: true });
}

const ajv = newAjv();
export const validateIndex = ajv.compile(loadSchema(INDEX_SCHEMA_FILE));
export const validatePart = ajv.compile(loadSchema(PART_SCHEMA_FILE));

/** エラーを「パス: メッセージ」の一覧にする（通ったら空） */
export function errors(validate, data) {
  return validate(data) ? [] : validate.errors.map((e) => `${e.instancePath || "/"}: ${e.message}`);
}
