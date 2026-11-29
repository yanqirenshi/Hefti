// このファイルは scripts/build-types.mjs が schema/*.json から作ります。直接編集しないでください。

/**
 * セクションの ID。出現順の連番で、入れ子の深さだけ「.」で区切る（s1 / s1.2 / s10.1.1）。ID は原本を作ったときに決まる名前で、位置を表す番号ではない。
 */
export type SectionId = string;

/**
 * 書籍の構造化 JSON（structure/<版>/）の index.json の形式。structure/ の下の版（元のデータから作る原本の original や、それを編集した版）は、どれも同じ形式を使う。全体の情報・ページの情報・ファイルの一覧・目次を持つ。分けたファイルの形式は structure-part.schema.json。知らないプロパティは許します。後工程が要素に情報を足して別の JSON にできるようにするためです（additionalProperties は false にしません）。このスキーマでは確かめられない約束（ID が structure/ 全体で重複しない、section_ref の先のファイルがある、index.json の files と実際のファイルが合う、など）は、読み込む側のプログラムが確かめます。
 */
export interface StructureIndex {
  /**
   * structure/ の形式の版。このスキーマは 2。
   */
  version: 2;
  /**
   * 本のタイトル。
   */
  title: string;
  /**
   * 原本の元になったデータの情報。知らないプロパティは許します。後工程が要素に情報を足して別の JSON にできるようにするためです（additionalProperties は false にしません）。
   */
  source: {
    /**
     * 元になったファイルの名前。原本を作る道具が決める（Tyggja は book.json）。
     */
    book: string;
    /**
     * 原本を作ったときの、元になったファイル（source.book）の SHA-256（16 進 64 文字）。今のファイルと比べて、原本を作った後に元のデータが変わっていないかを確かめる。
     */
    sha256: string;
    [k: string]: unknown;
  };
  /**
   * ファイルに分けるときに使った上限（1 ファイルの JSON の文字数）。
   */
  split_chars: number;
  /**
   * ページの一覧（読み順）。ページは、元のデータの区切り。スキャンした本では、白紙を除いたページで、柱・ノンブルは本文に入れず、ここに残す。ページを持たない元データでは、原本を作る道具が決めた区切り。
   */
  pages: PageInfo[];
  /**
   * 分けたファイルの一覧（読み順）。
   */
  files: FileEntry[];
  /**
   * 全セクションの目次（最上位のセクションから始まる木）。
   */
  toc: TocNode[];
  edition?: Edition;
  [k: string]: unknown;
}
/**
 * ページ 1 つ。知らないプロパティは許します。後工程が要素に情報を足して別の JSON にできるようにするためです（additionalProperties は false にしません）。
 */
export interface PageInfo {
  /**
   * ページ ID。p<番号>_<番号>（例: p006_1）。スキャンした本では、p<PDF のページ番号>_<見開きの何番目か>。ページを持たない元データでは、原本を作る道具が区切りを決めて番号を振る。body の source はこの ID を使う。
   */
  id: string;
  /**
   * そのページを読み取れたか。ok は成功。ocr_failed は、スキャンした本で、縮小してやり直しても OCR できなかったページ。OCR をしない元データでは、ok にする。
   */
  status: "ok" | "ocr_failed";
  /**
   * そのページの、本文ではないもの（読み順）。スキャンした本の柱・ノンブルなど。無ければ空の配列。
   */
  decorations: Decoration[];
  [k: string]: unknown;
}
/**
 * 本文ではないもの 1 つ（柱・ノンブルなど）。知らないプロパティは許します。後工程が要素に情報を足して別の JSON にできるようにするためです（additionalProperties は false にしません）。
 */
export interface Decoration {
  /**
   * header と footer はページ上下の柱（本のタイトルなど）、index はノンブル（ページ番号）など。
   */
  type: "header" | "footer" | "index";
  /**
   * 書かれている文字。
   */
  text: string;
  [k: string]: unknown;
}
/**
 * ファイル 1 つ。知らないプロパティは許します。後工程が要素に情報を足して別の JSON にできるようにするためです（additionalProperties は false にしません）。
 */
export interface FileEntry {
  /**
   * ファイルの名前（その版のフォルダ、structure/original/ などの中）。
   */
  file: string;
  /**
   * ファイルの先頭のセクションの ID。最初の見出しより前の本文のファイルは null。
   */
  id: SectionId | null;
  /**
   * 本文の文字数（空白を除く）。子セクションを別ファイルに分けたときは、そのファイルに入っている分だけ。
   */
  chars: number;
  /**
   * そのファイルの JSON の文字数。
   */
  json_chars: number;
  [k: string]: unknown;
}
/**
 * 目次の項目（セクション 1 つ）。子セクションを children に持つ木になる。知らないプロパティは許します。後工程が要素に情報を足して別の JSON にできるようにするためです（additionalProperties は false にしません）。
 */
export interface TocNode {
  id: SectionId;
  /**
   * セクションの階層。1 が最上位（HTML の h2 / Markdown の ## に当たる）。
   */
  level: number;
  /**
   * 見出しの本文。
   */
  title: string;
  /**
   * そのセクションの見出しが入っているファイルの名前。分けられずに親のファイルに入っているセクションは、親と同じ名前。
   */
  file: string;
  /**
   * 子セクションの目次の項目。
   */
  children: TocNode[];
  [k: string]: unknown;
}
/**
 * この版の情報。original（元のデータから作る原本）には無く、original を元に直した版にある。どの版を元に、だれが、いつ作ったかと、元の版から消した ID を持つ。知らないプロパティは許します。後工程が要素に情報を足して別の JSON にできるようにするためです（additionalProperties は false にしません）。
 */
export interface Edition {
  /**
   * 版の名前。structure/ の下のフォルダの名前と同じ（例: 01_ocr-fix）。
   */
  name: string;
  /**
   * 元にした版の名前（例: original）。要素の origin.edition は、この版を指す。
   */
  base: string;
  /**
   * 版を作った作業の名前。英小文字・数字・ハイフンで書く（ハイフン以外を 1 文字以上）。
   */
  editor: string;
  /**
   * 版を作った日時（タイムゾーンつき。例: 2026-11-24T16:36:59+09:00）。
   */
  created_at: string;
  /**
   * 元の版にあって、この版では消した要素の ID の一覧（無ければ空）。版から次の版を作るときは引き継ぐ。
   *
   * Items: 消した要素の ID。
   */
  retired_ids: string[];
  /**
   * 消した理由。キーは retired_ids にある ID、値は理由の文。次の版には引き継がない。
   */
  retired_notes?: {
    [k: string]: string;
  };
  [k: string]: unknown;
}

/**
 * 書籍の構造化 JSON（structure/<版>/）の、セクション単位のファイル（001_front.json、002_s1.json など）の形式。本文を「セクション（入れ子）→ パラグラフ → センテンス」で持ち、各要素に ID と元ページへの参照（source）がある。子セクションを別のファイルに分けたときは、section_ref で参照する。最初の見出しより前の本文のファイル（id が null）は、body に本文の要素が直接並ぶ。それ以外のファイルは、body が section 1 つ。知らないプロパティは許します。後工程が要素に情報を足して別の JSON にできるようにするためです（additionalProperties は false にしません）。このスキーマでは確かめられない約束（ID が structure/ 全体で重複しない、section_ref の先のファイルがある、index.json の files と実際のファイルが合う、など）は、読み込む側のプログラムが確かめます。
 */
export type StructurePart = FrontPart | SectionPart;
/**
 * 最初の見出しより前の本文に置ける要素。
 */
export type FrontNode = Paragraph | List | Figure | Caption | Table;
/**
 * 元のデータのどこから来たかを辿る参照の一覧。各要素は「ページID#ブロック番号」（例: p006_1#2）で、ページID は index.json の pages[].id、ブロック番号はそのページの中で元のデータの何番目のまとまりか（0 から）。数え方は、原本を作る道具が決める（Tyggja は、book.json のそのページの blocks の位置）。ページをまたいでつないだ段落は、複数の参照を持つ。
 *
 * Items: ページID#ブロック番号
 */
export type Source = string[];
export type BodyNode = Section | SectionRef | Paragraph | List | Figure | Caption | Table;

/**
 * 最初の見出しより前の本文のファイル（id が null）。body に本文の要素が直接並ぶ。
 */
export interface FrontPart {
  /**
   * structure/ の形式の版。このスキーマは 2。
   */
  version: 2;
  /**
   * このファイルの名前。読み順の連番とセクション ID（例: 015_s10.1.json、先頭の本文は 001_front.json）。
   */
  file: string;
  /**
   * ファイルの先頭のセクションより上の見出し（外側から順）。最上位のセクションと front は空。
   */
  ancestors: Ancestor[];
  /**
   * ファイルの先頭のセクションの ID。最初の見出しより前の本文のファイルは null。
   */
  id: null;
  /**
   * 本文の要素（読み順）。セクションは含まない。
   */
  body: FrontNode[];
  [k: string]: unknown;
}
/**
 * 上位の見出し 1 つ。知らないプロパティは許します。後工程が要素に情報を足して別の JSON にできるようにするためです（additionalProperties は false にしません）。
 */
export interface Ancestor {
  id: SectionId;
  /**
   * セクションの階層。1 が最上位（HTML の h2 / Markdown の ## に当たる）。
   */
  level: number;
  /**
   * 見出しの本文。
   */
  title: string;
  [k: string]: unknown;
}
/**
 * パラグラフ（段落）。本文は sentences にあり、パラグラフ自身は text を持たない。知らないプロパティは許します。後工程が要素に情報を足して別の JSON にできるようにするためです（additionalProperties は false にしません）。
 */
export interface Paragraph {
  /**
   * 要素の種類。
   */
  type: "paragraph";
  /**
   * パラグラフの ID（p12）。
   */
  id: string;
  source: Source;
  /**
   * 段落のセンテンス（読み順）。
   */
  sentences: Sentence[];
  [k: string]: unknown;
}
/**
 * センテンス。段落や箇条書きの項目の本文を持つ唯一の場所（パラグラフや項目に text は無い）。センテンスの text を順に連結すると、元の段落になる。知らないプロパティは許します。後工程が要素に情報を足して別の JSON にできるようにするためです（additionalProperties は false にしません）。
 */
export interface Sentence {
  /**
   * センテンスの ID。段落のセンテンスは p12.3、箇条書きのセンテンスは l1.2.3（l<箇条書き>.<項目>.<文>）。版を編集して文を足すときは、その段落（項目）でまだ使っていない番号を付ける。消した ID は使い回さない。並び順は配列の順で決まり、ID の大小は関係ない。
   */
  id: string;
  /**
   * センテンスの本文。文末の記号（。！？）のほか、区切りの後ろの空白や改行を末尾に含むことがある。
   */
  text: string;
  origin?: Origin;
  /**
   * このセンテンスを元の版から直した理由。origin があるときだけ付く。空の文字列でもよい。
   */
  note?: string;
  [k: string]: unknown;
}
/**
 * この要素が、元の版のどの要素から来たか。edition は元の版の名前、ids は元の要素の ID（足した文は空）、text は元の本文（足した文では付けない）。知らないプロパティは許します。後工程が要素に情報を足して別の JSON にできるようにするためです（additionalProperties は false にしません）。
 */
export interface Origin {
  /**
   * 元の版の名前（index.json の edition.base と同じ）。
   */
  edition: string;
  /**
   * 元の版の要素の ID の一覧。足した文は空。分けた文は、元の文の ID を持つ。表のセルでは、表の ID。
   *
   * Items: 元の版の要素の ID。
   */
  ids: string[];
  /**
   * 元の版の本文。足した文では付けない。
   */
  text?: string;
  [k: string]: unknown;
}
/**
 * 箇条書き。連続する項目を 1 つにまとめたもの。知らないプロパティは許します。後工程が要素に情報を足して別の JSON にできるようにするためです（additionalProperties は false にしません）。
 */
export interface List {
  /**
   * 要素の種類。
   */
  type: "list";
  /**
   * 箇条書きの ID（l3）。
   */
  id: string;
  source: Source;
  /**
   * 箇条書きの項目（読み順）。
   */
  items: ListItem[];
  [k: string]: unknown;
}
/**
 * 箇条書きの項目。知らないプロパティは許します。後工程が要素に情報を足して別の JSON にできるようにするためです（additionalProperties は false にしません）。
 */
export interface ListItem {
  /**
   * 項目の ID（l3.2）。
   */
  id: string;
  source: Source;
  /**
   * 項目のセンテンス（読み順）。
   */
  sentences: Sentence[];
  [k: string]: unknown;
}
/**
 * 図・写真。画像は figures/ に切り出してあり、src で参照する。知らないプロパティは許します。後工程が要素に情報を足して別の JSON にできるようにするためです（additionalProperties は false にしません）。
 */
export interface Figure {
  /**
   * 要素の種類。
   */
  type: "figure";
  /**
   * 図の ID（f4）。
   */
  id: string;
  /**
   * 画像ファイルの場所（出力フォルダからの相対パス。例: figures/p021_1_0.png。structure/original/ から見ると ../../figures/p021_1_0.png）。画像が無いときは null。
   */
  src: string | null;
  /**
   * 図の中に書かれている文字。スキャンした本では、OCR の結果。
   *
   * Items: 図の中の 1 まとまりの文字。
   */
  text: string[];
  source: Source;
  origin?: FigureOrigin;
  /**
   * 図の中の文字ごとの、直した理由。キーは text の何番目か（0 から）、値は理由の文。origin があるときだけ付く。
   */
  notes?: {
    [k: string]: string;
  };
  [k: string]: unknown;
}
/**
 * 図が、元の版のどの図から来たか。origin と同じ形だが、図の text が配列なので、text も文字列の配列になる。知らないプロパティは許します。後工程が要素に情報を足して別の JSON にできるようにするためです（additionalProperties は false にしません）。
 */
export interface FigureOrigin {
  /**
   * 元の版の名前（index.json の edition.base と同じ）。
   */
  edition: string;
  /**
   * 元の版の図の ID の一覧。
   *
   * Items: 元の版の要素の ID。
   */
  ids: string[];
  /**
   * 元の版の図の中の文字（図の text と同じ、文字列の配列）。
   *
   * Items: 図の中の 1 まとまりの文字。
   */
  text?: string[];
  [k: string]: unknown;
}
/**
 * 図表の説明（キャプション）。見出しに見えても図・表と数字で始まるものはここに入る。知らないプロパティは許します。後工程が要素に情報を足して別の JSON にできるようにするためです（additionalProperties は false にしません）。
 */
export interface Caption {
  /**
   * 要素の種類。
   */
  type: "caption";
  /**
   * 図表の説明の ID（c2）。
   */
  id: string;
  /**
   * 図表の説明の本文。
   */
  text: string;
  source: Source;
  origin?: Origin;
  /**
   * この図表の説明を元の版から直した理由。origin があるときだけ付く。空の文字列でもよい。
   */
  note?: string;
  [k: string]: unknown;
}
/**
 * 表。セルを行・列の位置つきで並べた形で、結合は row_span / col_span で表す。知らないプロパティは許します。後工程が要素に情報を足して別の JSON にできるようにするためです（additionalProperties は false にしません）。
 */
export interface Table {
  /**
   * 要素の種類。
   */
  type: "table";
  /**
   * 表の ID（t5）。
   */
  id: string;
  /**
   * 元のデータが示す行数（スキャンした本では、OCR が数えた行数）。分からないときは null。セルの位置から求めた大きさと違うことがある。
   */
  n_row: number | null;
  /**
   * 元のデータが示す列数（スキャンした本では、OCR が数えた列数）。分からないときは null。
   */
  n_col: number | null;
  /**
   * 表のセル（行・列の順）。結合で隠れるマスはセルを持たない。
   */
  cells: Cell[];
  source: Source;
  [k: string]: unknown;
}
/**
 * 表のセル 1 つ。知らないプロパティは許します。後工程が要素に情報を足して別の JSON にできるようにするためです（additionalProperties は false にしません）。
 */
export interface Cell {
  /**
   * 行の位置（0 から）。
   */
  row: number;
  /**
   * 列の位置（0 から）。
   */
  col: number;
  /**
   * 行方向に結合しているマス数（結合なしは 1）。
   */
  row_span: number;
  /**
   * 列方向に結合しているマス数（結合なしは 1）。
   */
  col_span: number;
  /**
   * セルの本文。
   */
  text: string;
  origin?: Origin;
  /**
   * このセルを元の版から直した理由。origin があるときだけ付く。空の文字列でもよい。
   */
  note?: string;
  [k: string]: unknown;
}
/**
 * セクションのファイル（id が null でない）。body は先頭のセクション 1 つ。
 */
export interface SectionPart {
  /**
   * structure/ の形式の版。このスキーマは 2。
   */
  version: 2;
  /**
   * このファイルの名前。読み順の連番とセクション ID（例: 015_s10.1.json、先頭の本文は 001_front.json）。
   */
  file: string;
  /**
   * ファイルの先頭のセクションより上の見出し（外側から順）。最上位のセクションと front は空。
   */
  ancestors: Ancestor[];
  id: SectionId;
  /**
   * 先頭のセクション 1 つ。
   */
  body: Section[];
  [k: string]: unknown;
}
/**
 * セクション（見出しとその下の内容）。children に、子セクションや本文の要素が読み順に並ぶ。知らないプロパティは許します。後工程が要素に情報を足して別の JSON にできるようにするためです（additionalProperties は false にしません）。
 */
export interface Section {
  /**
   * 要素の種類。
   */
  type: "section";
  id: SectionId;
  /**
   * セクションの階層。1 が最上位（HTML の h2 / Markdown の ## に当たる）。
   */
  level: number;
  /**
   * 見出しの本文。
   */
  title: string;
  source: Source;
  /**
   * セクションの中身（読み順）。入れ子の子セクションは section か、別ファイルに分けてあれば section_ref。
   */
  children: BodyNode[];
  [k: string]: unknown;
}
/**
 * 別のファイルに分けた子セクションへの参照。file の先のファイルの body の先頭が、その子セクション。知らないプロパティは許します。後工程が要素に情報を足して別の JSON にできるようにするためです（additionalProperties は false にしません）。
 */
export interface SectionRef {
  /**
   * 要素の種類。
   */
  type: "section_ref";
  id: SectionId;
  /**
   * セクションの階層。1 が最上位（HTML の h2 / Markdown の ## に当たる）。
   */
  level: number;
  /**
   * 子セクションの見出しの本文（参照先を開かずに目次が作れるように写してある）。
   */
  title: string;
  /**
   * 子セクションが入っているファイルの名前（同じ版のフォルダ、structure/original/ などの中。例: 016_s10.1.1.json）。
   */
  file: string;
  [k: string]: unknown;
}
