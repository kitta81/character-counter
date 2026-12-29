import type {
  CharacterTypeCounts,
  CounterSettings,
  LineEndingCounts,
  ManuscriptSize,
  TextStats,
} from './types';

export const DEFAULT_SETTINGS: CounterSettings = {
  manuscriptSize: 400,
};

const LINE_BREAK = /\r\n|\r|\n/;
const WHITESPACE = /\s/u;
// 英単語・数字のまとまり。アポストロフィやハイフンでつながる語（don't、well-known）は1語とする
const WORD = /[A-Za-z0-9]+(?:['’-][A-Za-z0-9]+)*/g;
/** 読了時間の目安の換算基準（1分あたりの文字数）。 */
export const READING_CHARS_PER_MINUTE = 600;
const SENTENCE_END = /[。！？.!?]+/g;
const HIRAGANA = /\p{Script=Hiragana}/gu;
// 長音符（ー）と中黒（・）は Script=Katakana ではないため明示的に含める
const KATAKANA = /[\p{Script=Katakana}ー・]/gu;
// 々・〇も Script=Han に含まれる。Script_Extensions=Han は中黒（・）まで含み
// カタカナと二重に数えてしまうため使わない
const KANJI = /\p{Script=Han}/gu;
const ALPHANUMERIC = /[A-Za-z0-9Ａ-Ｚａ-ｚ０-９]/gu;
// 数字は半角・全角のみ。漢数字（〇・一など）は漢字として数え、ここには含めない
const DIGITS = /[0-9０-９]/gu;
// 英字は半角・全角のみ。アクセント付き文字などは含めない
const LETTERS = /[A-Za-zＡ-Ｚａ-ｚ]/gu;
// 記号は句読点（P）と通貨・修飾・数学記号（Sc/Sk/Sm）。中黒（・）はカタカナ側で数えるため除き、
// 絵文字や★©等のその他の記号（So）は含めない
const SYMBOLS = /[\p{P}\p{Sc}\p{Sk}\p{Sm}]/gu;
// 絵文字は Extended_Pictographic と国旗用 Regional Indicator のコードポイント数。
// 肌色修飾子・異体字セレクタ（VS16）はどちらにも含まれないため数えず、国旗は2、国旗以外の
// ZWJでつながる絵文字は構成する絵文字の数分になる。★等のその他の記号（So）は含まないが、
// ©等 Extended_Pictographic の記号は含む
const EMOJI = /[\p{Extended_Pictographic}\p{Regional_Indicator}]/gu;

/** Unicodeコードポイント単位の文字数（サロゲートペアは1文字）。 */
function countCodePoints(text: string): number {
  return Array.from(text).length;
}

/**
 * テキストを集計する純粋関数。数え方の定義は spec.md「集計の仕様」参照。
 * 原稿用紙換算は改行を除いた文字数を1枚あたり字数で割り、切り上げた枚数と
 * 小数の枚数の両方を返す（空テキストはどちらも0）。
 */
export function countText(text: string, manuscriptSize: ManuscriptSize): TextStats {
  const characters = countCodePoints(text);
  const withoutWhitespace = Array.from(text).filter((ch) => !WHITESPACE.test(ch)).length;
  const withoutLineBreaks = countCodePoints(text.replace(/\r\n|\r|\n/g, ''));

  const lineList = text === '' ? [] : text.split(LINE_BREAK);
  const nonEmptyLines = lineList.filter((line) => line.trim() !== '').length;
  const emptyLines = lineList.length - nonEmptyLines;
  const paragraphs =
    text.trim() === ''
      ? 0
      : text
          .split(/(?:\r\n|\r|\n)[ \t\u3000]*(?:\r\n|\r|\n)/)
          .filter((block) => block.trim() !== '').length;

  const lineCharacterCounts = lineList.map((line) => countCodePoints(line));
  const longestLineCharacters = lineCharacterCounts.reduce((max, count) => Math.max(max, count), 0);

  const frequency = new Map<string, number>();
  for (const ch of text) {
    if (!WHITESPACE.test(ch)) frequency.set(ch, (frequency.get(ch) ?? 0) + 1);
  }
  // Mapは挿入順を保ち、sortは安定なので、同数は先に現れた文字が先に並ぶ
  const frequentCharacters = [...frequency.entries()]
    .map(([character, count]) => ({ character, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  const characterTypes: CharacterTypeCounts = {
    hiragana: text.match(HIRAGANA)?.length ?? 0,
    katakana: text.match(KATAKANA)?.length ?? 0,
    kanji: text.match(KANJI)?.length ?? 0,
    alphanumeric: text.match(ALPHANUMERIC)?.length ?? 0,
    digits: text.match(DIGITS)?.length ?? 0,
    letters: text.match(LETTERS)?.length ?? 0,
    symbols: (text.match(SYMBOLS) ?? []).filter((ch) => ch !== '・').length,
    emoji: text.match(EMOJI)?.length ?? 0,
  };

  const lineEndings: LineEndingCounts = { lf: 0, crlf: 0, cr: 0 };
  for (const match of text.match(/\r\n|\r|\n/g) ?? []) {
    if (match === '\r\n') lineEndings.crlf += 1;
    else if (match === '\r') lineEndings.cr += 1;
    else lineEndings.lf += 1;
  }

  const words = text.match(WORD)?.length ?? 0;
  const sentences = text.match(SENTENCE_END)?.length ?? 0;
  const bytes = new TextEncoder().encode(text).length;

  const manuscriptSheets =
    withoutLineBreaks === 0 ? 0 : Math.ceil(withoutLineBreaks / manuscriptSize);
  const manuscriptSheetsExact =
    withoutLineBreaks === 0 ? 0 : Math.round((withoutLineBreaks / manuscriptSize) * 100) / 100;
  const manuscriptRemainingCharacters =
    withoutLineBreaks === 0
      ? manuscriptSize
      : (manuscriptSize - (withoutLineBreaks % manuscriptSize)) % manuscriptSize;

  return {
    characters,
    charactersWithoutWhitespace: withoutWhitespace,
    charactersWithoutLineBreaks: withoutLineBreaks,
    lines: lineList.length,
    nonEmptyLines,
    emptyLines,
    paragraphs,
    words,
    sentences,
    bytes,
    manuscriptSheets,
    manuscriptSheetsExact,
    readingTimeSeconds: Math.ceil((withoutWhitespace / READING_CHARS_PER_MINUTE) * 60),
    longestLineCharacters,
    manuscriptRemainingCharacters,
    frequentCharacters,
    lineCharacterCounts,
    averageLineCharacters: lineList.length === 0 ? 0 : withoutLineBreaks / lineList.length,
    characterTypes,
    lineEndings,
    hiraganaRatio: characterRatio(characterTypes.hiragana, withoutWhitespace),
    katakanaRatio: characterRatio(characterTypes.katakana, withoutWhitespace),
    kanjiRatio: characterRatio(characterTypes.kanji, withoutWhitespace),
    // 空白数（改行除く）= 改行除く文字数 − 空白・改行除く文字数。分母は改行除く文字数
    whitespaceRatio: characterRatio(withoutLineBreaks - withoutWhitespace, withoutLineBreaks),
    lettersRatio: characterRatio(characterTypes.letters, withoutWhitespace),
    digitsRatio: characterRatio(characterTypes.digits, withoutWhitespace),
    averageSentenceCharacters: sentences === 0 ? 0 : withoutWhitespace / sentences,
  };
}

/** 分母に対する百分率（小数第1位まで。分母0は0）。 */
function characterRatio(count: number, total: number): number {
  return total === 0 ? 0 : Math.round((count / total) * 1000) / 10;
}

/** 設定を正規化する。未知の値は既定値に寄せる。 */
export function normalizeSettings(input: Partial<CounterSettings>): CounterSettings {
  return {
    manuscriptSize: input.manuscriptSize === 200 ? 200 : 400,
  };
}
