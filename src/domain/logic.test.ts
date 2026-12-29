import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS, countText, normalizeSettings } from './logic';

describe('countText', () => {
  it('空テキストはすべて0になる', () => {
    expect(countText('', 400)).toEqual({
      characters: 0,
      charactersWithoutWhitespace: 0,
      charactersWithoutLineBreaks: 0,
      lines: 0,
      nonEmptyLines: 0,
      emptyLines: 0,
      paragraphs: 0,
      words: 0,
      sentences: 0,
      bytes: 0,
      manuscriptSheets: 0,
      manuscriptSheetsExact: 0,
      readingTimeSeconds: 0,
      longestLineCharacters: 0,
      manuscriptRemainingCharacters: 400,
      frequentCharacters: [],
      lineCharacterCounts: [],
      averageLineCharacters: 0,
      characterTypes: {
        hiragana: 0,
        katakana: 0,
        kanji: 0,
        alphanumeric: 0,
        digits: 0,
        letters: 0,
        symbols: 0,
        emoji: 0,
      },
      lineEndings: { lf: 0, crlf: 0, cr: 0 },
      hiraganaRatio: 0,
      katakanaRatio: 0,
      kanjiRatio: 0,
      whitespaceRatio: 0,
      lettersRatio: 0,
      digitsRatio: 0,
      averageSentenceCharacters: 0,
    });
  });

  it('日本語テキストの文字数・バイト数・文の数を数える', () => {
    const stats = countText('こんにちは。世界！', 400);
    expect(stats.characters).toBe(9);
    expect(stats.charactersWithoutWhitespace).toBe(9);
    expect(stats.bytes).toBe(27); // 日本語・句読点はUTF-8で3バイト
    expect(stats.sentences).toBe(2);
    expect(stats.lines).toBe(1);
    expect(stats.paragraphs).toBe(1);
  });

  it('空白・タブ・全角スペース・改行を除いた文字数を数える', () => {
    const stats = countText('a b\tc　d\ne', 400);
    expect(stats.characters).toBe(9);
    expect(stats.charactersWithoutWhitespace).toBe(5);
    expect(stats.charactersWithoutLineBreaks).toBe(8);
    expect(stats.lines).toBe(2);
  });

  it('サロゲートペア（絵文字）は1文字として数える', () => {
    const stats = countText('😀a', 400);
    expect(stats.characters).toBe(2);
    expect(stats.bytes).toBe(5);
  });

  it('CRLF・CR・LFの改行をすべて行区切りとして数える', () => {
    expect(countText('a\r\nb\rc\nd', 400).lines).toBe(4);
    expect(countText('a\r\nb', 400).charactersWithoutLineBreaks).toBe(2);
    expect(countText('a\n', 400).lines).toBe(2);
  });

  it('空行を除いた行数と段落数を数える', () => {
    const stats = countText('一行目\n二行目\n\n三行目\n   \n四行目', 400);
    expect(stats.lines).toBe(6);
    expect(stats.nonEmptyLines).toBe(4);
    expect(stats.paragraphs).toBe(3);
  });

  it('空白だけのテキストは段落0・空でない行0になる', () => {
    const stats = countText('  \n　\n', 400);
    expect(stats.paragraphs).toBe(0);
    expect(stats.nonEmptyLines).toBe(0);
    expect(stats.charactersWithoutWhitespace).toBe(0);
  });

  it('英単語・数字を単語として数え、アポストロフィやハイフンの語は1語にする', () => {
    expect(countText("Hello world, don't stop. well-known 123", 400).words).toBe(6);
    expect(countText('日本語だけの文', 400).words).toBe(0);
    expect(countText('abc123 def', 400).words).toBe(2);
  });

  it('文末記号の連続は1文として数える', () => {
    expect(countText('すごい！！本当？？はい。', 400).sentences).toBe(3);
    expect(countText('Wait... really?! Yes.', 400).sentences).toBe(3);
    expect(countText('句読点なし', 400).sentences).toBe(0);
  });

  it('原稿用紙換算は改行を除いた文字数で切り上げる', () => {
    expect(countText('あ'.repeat(400), 400).manuscriptSheets).toBe(1);
    expect(countText('あ'.repeat(401), 400).manuscriptSheets).toBe(2);
    expect(countText('あ'.repeat(401), 400).manuscriptSheetsExact).toBe(1);
    expect(countText('あ'.repeat(600), 400).manuscriptSheetsExact).toBe(1.5);
    // 改行は原稿用紙のマスを消費しない扱い
    expect(countText(`${'あ'.repeat(400)}\n`, 400).manuscriptSheets).toBe(1);
  });

  it('読了時間の目安は空白・改行を除く文字数を1分600字で換算し秒に切り上げる', () => {
    expect(countText('あ'.repeat(600), 400).readingTimeSeconds).toBe(60);
    expect(countText('あ'.repeat(601), 400).readingTimeSeconds).toBe(61);
    expect(countText('あ い\nう', 400).readingTimeSeconds).toBe(1);
    expect(countText('  \n', 400).readingTimeSeconds).toBe(0);
  });

  it('200字詰めでも換算できる', () => {
    const stats = countText('あ'.repeat(450), 200);
    expect(stats.manuscriptSheets).toBe(3);
    expect(stats.manuscriptSheetsExact).toBe(2.25);
  });
});

describe('normalizeSettings', () => {
  it('既定値は400字詰め', () => {
    expect(DEFAULT_SETTINGS).toEqual({ manuscriptSize: 400 });
  });

  it('200はそのまま、未知の値は400に寄せる', () => {
    expect(normalizeSettings({ manuscriptSize: 200 })).toEqual({ manuscriptSize: 200 });
    expect(normalizeSettings({ manuscriptSize: 400 })).toEqual({ manuscriptSize: 400 });
    expect(normalizeSettings({})).toEqual({ manuscriptSize: 400 });
    expect(normalizeSettings({ manuscriptSize: 999 as unknown as 200 })).toEqual({
      manuscriptSize: 400,
    });
  });
});

describe('countText 最も長い行', () => {
  it('最も長い行の文字数を数える（空白含む・改行除く）', () => {
    expect(countText('ab\nabcd\na', 400).longestLineCharacters).toBe(4);
    expect(countText('a b\ncd', 400).longestLineCharacters).toBe(3);
    expect(countText('単一行', 400).longestLineCharacters).toBe(3);
  });

  it('最も長い行は改行の種類によらず、絵文字は1文字で数える', () => {
    expect(countText('ab\r\nabcde\rxy', 400).longestLineCharacters).toBe(5);
    expect(countText('😀😀\na', 400).longestLineCharacters).toBe(2);
    expect(countText('\n\n', 400).longestLineCharacters).toBe(0);
  });
});

describe('countText 原稿用紙の残り文字数', () => {
  it('現在の枚が満杯になるまでの残り文字数を返す', () => {
    expect(countText('', 400).manuscriptRemainingCharacters).toBe(400);
    expect(countText('あ', 400).manuscriptRemainingCharacters).toBe(399);
    expect(countText('あ'.repeat(399), 400).manuscriptRemainingCharacters).toBe(1);
    expect(countText('あ'.repeat(400), 400).manuscriptRemainingCharacters).toBe(0);
    expect(countText('あ'.repeat(401), 400).manuscriptRemainingCharacters).toBe(399);
    expect(countText('あ'.repeat(800), 400).manuscriptRemainingCharacters).toBe(0);
  });

  it('改行は残り文字数に数えず、200字詰めにも追随する', () => {
    expect(countText(`${'あ'.repeat(400)}\n`, 400).manuscriptRemainingCharacters).toBe(0);
    expect(countText('', 200).manuscriptRemainingCharacters).toBe(200);
    expect(countText('あ'.repeat(450), 200).manuscriptRemainingCharacters).toBe(150);
  });
});

describe('countText 頻出文字トップ5', () => {
  it('空白・改行を除いた文字の出現回数上位5文字を返す', () => {
    expect(countText('あああいいう え\nおか', 400).frequentCharacters).toEqual([
      { character: 'あ', count: 3 },
      { character: 'い', count: 2 },
      { character: 'う', count: 1 },
      { character: 'え', count: 1 },
      { character: 'お', count: 1 },
    ]);
  });

  it('同数の場合は先に現れた文字を先に並べ、絵文字は1文字で数える', () => {
    expect(countText('baab', 400).frequentCharacters).toEqual([
      { character: 'b', count: 2 },
      { character: 'a', count: 2 },
    ]);
    expect(countText('😀😀a', 400).frequentCharacters).toEqual([
      { character: '😀', count: 2 },
      { character: 'a', count: 1 },
    ]);
    expect(countText('  \n　', 400).frequentCharacters).toEqual([]);
  });
});

describe('countText 行ごとの文字数', () => {
  it('各行の文字数を順に返す（空白含む・改行除く）', () => {
    expect(countText('ab\nabcd\na', 400).lineCharacterCounts).toEqual([2, 4, 1]);
    expect(countText('a b\n\ncd', 400).lineCharacterCounts).toEqual([3, 0, 2]);
    expect(countText('単一行', 400).lineCharacterCounts).toEqual([3]);
  });

  it('改行の種類によらず、絵文字は1文字で数える', () => {
    expect(countText('ab\r\n😀😀\rxy', 400).lineCharacterCounts).toEqual([2, 2, 2]);
    expect(countText('\n', 400).lineCharacterCounts).toEqual([0, 0]);
  });
});

describe('countText 平均行長', () => {
  it('改行を除いた文字数を空行を含む行数で割った値を返す（丸めは表示側）', () => {
    expect(countText('abcd\nab', 400).averageLineCharacters).toBe(3);
    expect(countText('abc\na', 400).averageLineCharacters).toBe(2);
    expect(countText('ab\n\ncd', 400).averageLineCharacters).toBeCloseTo(4 / 3);
    expect(countText('単一行', 400).averageLineCharacters).toBe(3);
    expect(countText('\n', 400).averageLineCharacters).toBe(0);
  });
});

describe('countText 文字種内訳', () => {
  it('ひらがな・カタカナ・漢字・英数字を数える', () => {
    expect(countText('あいうアイ漢字々〇ab12', 400).characterTypes).toEqual({
      hiragana: 3,
      katakana: 2,
      kanji: 4,
      alphanumeric: 4,
      digits: 2,
      letters: 2,
      symbols: 0,
      emoji: 0,
    });
    expect(countText('Ａｂ１２', 400).characterTypes.alphanumeric).toBe(4);
  });

  it('ひらがな割合は空白・改行を除く文字数に対する百分率（小数第1位）', () => {
    // ひらがな3字 / 空白除く11字 = 27.272...% → 27.3
    expect(countText('あいうアイ漢字ab12', 400).hiraganaRatio).toBe(27.3);
    expect(countText('あいう', 400).hiraganaRatio).toBe(100);
    expect(countText('漢字', 400).hiraganaRatio).toBe(0);
    // 空白・改行は分母に入らない
    expect(countText('あ 漢\n', 400).hiraganaRatio).toBe(50);
    expect(countText('', 400).hiraganaRatio).toBe(0);
    expect(countText('  \n', 400).hiraganaRatio).toBe(0);
  });

  it('カタカナ割合は空白・改行を除く文字数に対する百分率（小数第1位）', () => {
    // カタカナ2字 / 空白除く11字 = 18.181...% → 18.2
    expect(countText('あいうアイ漢字ab12', 400).katakanaRatio).toBe(18.2);
    expect(countText('アイ', 400).katakanaRatio).toBe(100);
    expect(countText('カー', 400).katakanaRatio).toBe(100); // 長音符もカタカナ
    expect(countText('漢字', 400).katakanaRatio).toBe(0);
    // 空白・改行は分母に入らない
    expect(countText('ア 漢\n', 400).katakanaRatio).toBe(50);
    expect(countText('', 400).katakanaRatio).toBe(0);
    expect(countText('  \n', 400).katakanaRatio).toBe(0);
  });

  it('漢字割合は空白・改行を除く文字数に対する百分率（小数第1位）', () => {
    // 漢字2字 / 空白除く11字 = 18.181...% → 18.2
    expect(countText('あいうアイ漢字ab12', 400).kanjiRatio).toBe(18.2);
    expect(countText('漢字', 400).kanjiRatio).toBe(100);
    expect(countText('々〇', 400).kanjiRatio).toBe(100); // 々・〇も漢字
    expect(countText('あいう', 400).kanjiRatio).toBe(0);
    // 空白・改行は分母に入らない
    expect(countText('漢 あ\n', 400).kanjiRatio).toBe(50);
    expect(countText('', 400).kanjiRatio).toBe(0);
    expect(countText('  \n', 400).kanjiRatio).toBe(0);
  });

  it('長音符と中黒はカタカナに含め、空白・絵文字は文字種に数えない（記号は別に数える）', () => {
    expect(countText('カタカナー・', 400).characterTypes.katakana).toBe(6);
    expect(countText('あ 。、😀\n', 400).characterTypes).toEqual({
      hiragana: 1,
      katakana: 0,
      kanji: 0,
      alphanumeric: 0,
      digits: 0,
      letters: 0,
      symbols: 2, // 。、は記号として数える
      emoji: 1, // 😀は絵文字として別に数える
    });
  });
});

describe('countText 空行数', () => {
  it('空行と空白だけの行を空行として数える', () => {
    const stats = countText('一行目\n二行目\n\n三行目\n   \n四行目', 400);
    expect(stats.emptyLines).toBe(2);
    expect(stats.lines).toBe(stats.nonEmptyLines + stats.emptyLines);
  });

  it('空テキストは0、末尾改行で生じる行も空行として数える', () => {
    expect(countText('', 400).emptyLines).toBe(0);
    expect(countText('a\n', 400).emptyLines).toBe(1);
    expect(countText('\n\n', 400).emptyLines).toBe(3);
    expect(countText('  \n　\n', 400).emptyLines).toBe(3);
    expect(countText('abc', 400).emptyLines).toBe(0);
  });
});

describe('countText 数字の文字数', () => {
  it('半角・全角の数字を数え、英数字にも含まれる', () => {
    const stats = countText('ab12３４', 400);
    expect(stats.characterTypes.digits).toBe(4);
    expect(stats.characterTypes.alphanumeric).toBe(6);
  });

  it('漢数字は数字に数えず、空テキストは0', () => {
    expect(countText('〇一二三', 400).characterTypes.digits).toBe(0);
    expect(countText('', 400).characterTypes.digits).toBe(0);
    expect(countText('あいう', 400).characterTypes.digits).toBe(0);
  });
});

describe('countText 英字の文字数', () => {
  it('半角・全角の英字を数え、英字＋数字＝英数字になる', () => {
    const stats = countText('abＡｂ12３４', 400);
    expect(stats.characterTypes.letters).toBe(4);
    expect(stats.characterTypes.letters + stats.characterTypes.digits).toBe(
      stats.characterTypes.alphanumeric,
    );
  });

  it('数字・記号・日本語は数えず、空テキストは0', () => {
    expect(countText('12３４、。あ漢', 400).characterTypes.letters).toBe(0);
    expect(countText('', 400).characterTypes.letters).toBe(0);
  });
});

describe('countText 改行コード', () => {
  it('LFのみ・CRLFのみ・CRのみを数える（CRLFは二重に数えない）', () => {
    expect(countText('a\nb\nc', 400).lineEndings).toEqual({ lf: 2, crlf: 0, cr: 0 });
    expect(countText('a\r\nb\r\nc', 400).lineEndings).toEqual({ lf: 0, crlf: 2, cr: 0 });
    expect(countText('a\rb\rc', 400).lineEndings).toEqual({ lf: 0, crlf: 0, cr: 2 });
  });

  it('混在した改行コードを種類ごとに数える', () => {
    expect(countText('a\nb\r\nc\rd\n', 400).lineEndings).toEqual({ lf: 2, crlf: 1, cr: 1 });
  });

  it('改行が無ければすべて0になる', () => {
    expect(countText('abc', 400).lineEndings).toEqual({ lf: 0, crlf: 0, cr: 0 });
  });
});

describe('countText 空白の割合', () => {
  it('空白・タブ・全角スペースの割合を改行を除く文字数に対して返す（小数第1位）', () => {
    // 空白3字 / 改行除く7字 = 42.857...% → 42.9
    expect(countText('a b\tc　d', 400).whitespaceRatio).toBe(42.9);
    // 空白1字 / 改行除く3字 = 33.333...% → 33.3
    expect(countText('a b', 400).whitespaceRatio).toBe(33.3);
  });

  it('改行は分子・分母どちらにも入れず、空・改行だけでは0', () => {
    expect(countText('a b\ncd', 400).whitespaceRatio).toBe(20);
    expect(countText('a\r\nb\rc', 400).whitespaceRatio).toBe(0);
    expect(countText('', 400).whitespaceRatio).toBe(0);
    expect(countText('\n\n', 400).whitespaceRatio).toBe(0);
    expect(countText('   ', 400).whitespaceRatio).toBe(100);
  });
});

describe('countText 記号の文字数', () => {
  it('句読点と通貨・修飾・数学記号を数える', () => {
    // 。！ + = ¥ の5字
    expect(countText('こんにちは。世界！a+b=c ¥100', 400).characterTypes.symbols).toBe(5);
    // 「」（）@#%_ の8字
    expect(countText('「あ」(い)@#%_', 400).characterTypes.symbols).toBe(8);
  });

  it('中黒・長音符・絵文字・空白・改行は記号に数えない', () => {
    expect(countText('カタカナ・ー 😀\n★©', 400).characterTypes.symbols).toBe(0);
    expect(countText('', 400).characterTypes.symbols).toBe(0);
  });
});

describe('countText 英字の割合', () => {
  it('英字（半角・全角）の割合を空白・改行を除く文字数に対して返す（小数第1位）', () => {
    // 英字2字 / 空白除く11字 = 18.181...% → 18.2
    expect(countText('あいうアイ漢字ab12', 400).lettersRatio).toBe(18.2);
    expect(countText('abＡｂ', 400).lettersRatio).toBe(100);
    // 数字・アクセント付き文字は英字に数えない
    expect(countText('a1é', 400).lettersRatio).toBe(33.3);
  });

  it('空白・改行は分母に入らず、空・空白だけでは0', () => {
    expect(countText('a あ\n', 400).lettersRatio).toBe(50);
    expect(countText('', 400).lettersRatio).toBe(0);
    expect(countText('  \n', 400).lettersRatio).toBe(0);
  });
});

describe('countText 絵文字の文字数', () => {
  it('絵文字を数え、肌色修飾子と異体字セレクタは数えない', () => {
    // 😀・👍・❤・国旗のRegional Indicator2つ = 5
    expect(countText('😀👍🏽❤️🇯🇵', 400).characterTypes.emoji).toBe(5);
    expect(countText('あいう', 400).characterTypes.emoji).toBe(0);
  });

  it('★や半角数字・#は数えず、©は絵文字として数え、空テキストは0', () => {
    expect(countText('★123#', 400).characterTypes.emoji).toBe(0);
    expect(countText('©', 400).characterTypes.emoji).toBe(1);
    expect(countText('', 400).characterTypes.emoji).toBe(0);
  });
});

describe('countText 平均文長', () => {
  it('空白・改行を除く文字数を文の数で割った値を返す', () => {
    // 空白除く7字 / 2文 = 3.5
    expect(countText('あいう。かき。', 400).averageSentenceCharacters).toBe(3.5);
    // 空白除く14字 / 2文 = 7
    expect(countText('Hello world! Hi.', 400).averageSentenceCharacters).toBe(7);
    // 空白・改行は分子に入らない
    expect(countText('あ い。\n', 400).averageSentenceCharacters).toBe(3);
  });

  it('文末記号がない・空テキストでは0', () => {
    expect(countText('あいう', 400).averageSentenceCharacters).toBe(0);
    expect(countText('', 400).averageSentenceCharacters).toBe(0);
  });
});

describe('countText 数字の割合', () => {
  it('数字（半角・全角）の割合を空白・改行を除く文字数に対して返す（小数第1位）', () => {
    // 数字2字 / 空白除く11字 = 18.181...% → 18.2
    expect(countText('あいうアイ漢字ab12', 400).digitsRatio).toBe(18.2);
    expect(countText('１２', 400).digitsRatio).toBe(100);
    // 漢数字は数字に数えない
    expect(countText('〇一', 400).digitsRatio).toBe(0);
  });

  it('空白・改行は分母に入らず、空・空白だけでは0', () => {
    expect(countText('1 あ\n', 400).digitsRatio).toBe(50);
    expect(countText('', 400).digitsRatio).toBe(0);
    expect(countText('  \n', 400).digitsRatio).toBe(0);
  });
});
