/** 原稿用紙1枚あたりの字数。400字詰め（既定）または200字詰め。 */
export type ManuscriptSize = 200 | 400;

/** 保存する設定。入力テキスト自体は保存しない。 */
export interface CounterSettings {
  manuscriptSize: ManuscriptSize;
}

/** 頻出文字1件分（文字と出現回数）。 */
/** 文字種内訳（空白・記号・絵文字はどれにも数えない）。 */
export interface CharacterTypeCounts {
  hiragana: number;
  katakana: number;
  kanji: number;
  alphanumeric: number;
  /** 数字（半角・全角）の文字数。英数字の内数で、漢数字は含まない */
  digits: number;
  /** 英字（半角・全角）の文字数。英数字の内数で、英字＋数字＝英数字 */
  letters: number;
  /** 記号の文字数（句読点と通貨・修飾・数学記号。中黒・長音符・絵文字・その他の記号は含まない） */
  symbols: number;
  /** 絵文字の文字数（Extended_Pictographicと国旗用Regional Indicatorのコードポイント数。肌色修飾子・異体字セレクタは含まない） */
  emoji: number;
}

/** 改行コードの種類ごとの件数（CRLFは1件として数え、LF・CRと二重に数えない）。 */
export interface LineEndingCounts {
  lf: number;
  crlf: number;
  cr: number;
}

export interface FrequentCharacter {
  character: string;
  count: number;
}

/** テキストの集計結果。数え方の定義は spec.md「集計の仕様」を参照。 */
export interface TextStats {
  /** 文字数（空白・改行を含む、Unicodeコードポイント単位） */
  characters: number;
  /** 文字数（空白・タブ・改行など空白文字を除く） */
  charactersWithoutWhitespace: number;
  /** 文字数（改行のみ除く。原稿用紙換算の元になる） */
  charactersWithoutLineBreaks: number;
  /** 行数（空テキストは0） */
  lines: number;
  /** 空でない行の数 */
  nonEmptyLines: number;
  /** 空行の数（空白だけの行を含む。行数 − 空でない行数） */
  emptyLines: number;
  /** 段落数（空行で区切られた、空でないまとまりの数） */
  paragraphs: number;
  /** 英単語・数字の単語数 */
  words: number;
  /** 文の数（。！？.!? の区切りで数える） */
  sentences: number;
  /** UTF-8でのバイト数 */
  bytes: number;
  /** 原稿用紙換算の枚数（切り上げ。空テキストは0） */
  manuscriptSheets: number;
  /** 原稿用紙換算の枚数（小数。表示用に小数第2位まで） */
  manuscriptSheetsExact: number;
  /** 読了時間の目安（秒。空白・改行を除く文字数を1分あたり600字で換算し切り上げ。空は0） */
  readingTimeSeconds: number;
  /** 最も長い行の文字数（空白含む・改行除く、コードポイント単位。空テキストは0） */
  longestLineCharacters: number;
  /** 現在の原稿用紙の枚が満杯になるまでの残り文字数（空は1枚分、ちょうど満杯は0） */
  manuscriptRemainingCharacters: number;
  /** 頻出文字トップ5（空白・改行を除く。同数は先に現れた順。空は空配列） */
  frequentCharacters: FrequentCharacter[];
  /** 行ごとの文字数（空白含む・改行除く、コードポイント単位。空テキストは空配列） */
  lineCharacterCounts: number[];
  /** 平均行長（改行を除いた文字数÷行数。丸めは表示側で行う。空テキストは0） */
  averageLineCharacters: number;
  /** 文字種内訳（ひらがな・カタカナ・漢字・英数字と、その内数の数字・英字） */
  characterTypes: CharacterTypeCounts;
  /** 改行コードの種類ごとの件数 */
  lineEndings: LineEndingCounts;
  /** ひらがな割合（空白・改行を除く文字数に対する百分率、小数第1位まで。空は0） */
  hiraganaRatio: number;
  /** カタカナ割合（空白・改行を除く文字数に対する百分率、小数第1位まで。空は0） */
  katakanaRatio: number;
  /** 漢字割合（空白・改行を除く文字数に対する百分率、小数第1位まで。空は0） */
  kanjiRatio: number;
  /** 空白の割合（改行を除く空白文字数÷改行を除く文字数の百分率、小数第1位まで。改行は分子・分母に入れず、空・改行だけは0） */
  whitespaceRatio: number;
  /** 英字割合（空白・改行を除く文字数に対する百分率、小数第1位まで。空は0） */
  lettersRatio: number;
  /** 数字の割合（空白・改行を除く文字数に対する百分率、小数第1位まで。空は0） */
  digitsRatio: number;
  /** 平均文長（空白・改行を除く文字数÷文の数。丸めは表示側で行う。文の数が0なら0） */
  averageSentenceCharacters: number;
}
