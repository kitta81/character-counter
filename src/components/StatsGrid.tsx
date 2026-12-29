import { Badge, Group, Paper, SimpleGrid, Text } from '@mantine/core';
import type { LineEndingCounts, ManuscriptSize, TextStats } from '../domain/types';

interface StatsGridProps {
  stats: TextStats;
  manuscriptSize: ManuscriptSize;
}

interface StatItem {
  label: string;
  value: string;
  note?: string;
  // 最もよく見られる項目（空白・改行を除く文字数）を強調表示する
  highlighted?: boolean;
}

function formatReadingTime(totalSeconds: number): string {
  if (totalSeconds < 60) return `約${totalSeconds}秒`;
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return seconds === 0 ? `約${minutes}分` : `約${minutes}分${seconds}秒`;
}

function formatLineEndings(lineEndings: LineEndingCounts): { value: string; note: string } {
  const present = (
    [
      ['LF', lineEndings.lf],
      ['CRLF', lineEndings.crlf],
      ['CR', lineEndings.cr],
    ] as const
  ).filter(([, count]) => count > 0);
  const first = present[0];
  if (!first) return { value: '—', note: '改行なし' };
  const note = present.map(([name, count]) => `${name} ${count}件`).join('・');
  return { value: present.length === 1 ? first[0] : '混在', note };
}

/** 集計結果の一覧表示。数え方の定義は spec.md「集計の仕様」参照。 */
export function StatsGrid({ stats, manuscriptSize }: StatsGridProps) {
  const items: StatItem[] = [
    { label: '文字数（空白・改行含む）', value: `${stats.characters}字` },
    {
      label: '文字数（空白・改行除く）',
      value: `${stats.charactersWithoutWhitespace}字`,
      highlighted: true,
    },
    { label: '文字数（改行のみ除く）', value: `${stats.charactersWithoutLineBreaks}字` },
    {
      label: '最も長い行の文字数',
      value: `${stats.longestLineCharacters}字`,
      note: '空白含む・改行除く',
    },
    {
      label: '行数',
      value: `${stats.lines}行`,
      note: `空行を除く ${stats.nonEmptyLines}行・空行 ${stats.emptyLines}行`,
    },
    {
      label: '行ごとの文字数',
      value:
        stats.lineCharacterCounts.length === 0
          ? '—'
          : stats.lineCharacterCounts.map((count, i) => `${i + 1}行目: ${count}字`).join('、'),
      note: '空白含む・改行除く',
    },
    {
      label: '平均行長',
      value: `${stats.averageLineCharacters.toFixed(1)}字`,
      note: '改行除く文字数÷行数',
    },
    {
      label: '改行コード',
      ...formatLineEndings(stats.lineEndings),
    },
    {
      label: '文字種内訳',
      value: `ひらがな${stats.characterTypes.hiragana}字、カタカナ${stats.characterTypes.katakana}字、漢字${stats.characterTypes.kanji}字、英数字${stats.characterTypes.alphanumeric}字`,
      note: '空白・記号・絵文字は含まない',
    },
    {
      label: 'ひらがな割合',
      value: `${stats.hiraganaRatio.toFixed(1)}%`,
      note: '空白・改行を除く文字数に対する割合',
    },
    {
      label: 'カタカナ割合',
      value: `${stats.katakanaRatio.toFixed(1)}%`,
      note: '空白・改行を除く文字数に対する割合',
    },
    {
      label: '漢字割合',
      value: `${stats.kanjiRatio.toFixed(1)}%`,
      note: '空白・改行を除く文字数に対する割合',
    },
    {
      label: '空白の割合',
      value: `${stats.whitespaceRatio.toFixed(1)}%`,
      note: '改行を除く文字数に対する割合（改行は含まない）',
    },
    {
      label: '数字の文字数',
      value: `${stats.characterTypes.digits}字`,
      note: '半角・全角（漢数字は含まない）',
    },
    {
      label: '数字の割合',
      value: `${stats.digitsRatio.toFixed(1)}%`,
      note: '空白・改行を除く文字数に対する割合',
    },
    {
      label: '英字の文字数',
      value: `${stats.characterTypes.letters}字`,
      note: '半角・全角（数字は含まない）',
    },
    {
      label: '英字の割合',
      value: `${stats.lettersRatio.toFixed(1)}%`,
      note: '空白・改行を除く文字数に対する割合',
    },
    {
      label: '記号の文字数',
      value: `${stats.characterTypes.symbols}字`,
      note: '句読点・通貨・数学記号等（中黒・絵文字は含まない）',
    },
    {
      label: '絵文字の文字数',
      value: `${stats.characterTypes.emoji}字`,
      note: '肌色・異体字セレクタは数えない（国旗は2字）',
    },
    { label: '段落数', value: `${stats.paragraphs}段落` },
    { label: '単語数（英単語・数字）', value: `${stats.words}語` },
    { label: '文の数', value: `${stats.sentences}文` },
    {
      label: '平均文長',
      value: `${stats.averageSentenceCharacters.toFixed(1)}字`,
      note: '空白・改行除く文字数÷文の数',
    },
    { label: 'バイト数（UTF-8）', value: `${stats.bytes}バイト` },
    {
      label: `原稿用紙換算（${manuscriptSize}字詰め）`,
      value: `${stats.manuscriptSheets}枚`,
      note: `約${stats.manuscriptSheetsExact.toFixed(2)}枚分・${
        stats.manuscriptRemainingCharacters === 0
          ? 'ちょうど満杯'
          : `あと${stats.manuscriptRemainingCharacters}字で満杯`
      }`,
    },
    {
      label: '頻出文字トップ5',
      value:
        stats.frequentCharacters.length === 0
          ? '—'
          : stats.frequentCharacters.map((f) => `${f.character}（${f.count}回）`).join('、'),
      note: '空白・改行を除く',
    },
    {
      label: '読了時間の目安',
      value: formatReadingTime(stats.readingTimeSeconds),
      note: '1分あたり600字で換算',
    },
  ];

  return (
    <SimpleGrid cols={{ base: 2, sm: 3 }} spacing="sm" aria-label="集計結果">
      {items.map((item) => (
        <Paper
          key={item.label}
          withBorder
          p="md"
          radius="md"
          bd={item.highlighted ? '2px solid blue.6' : undefined}
        >
          <Group gap="xs">
            <Text
              size="sm"
              c={item.highlighted ? undefined : 'dimmed'}
              fw={item.highlighted ? 700 : undefined}
            >
              {item.label}
            </Text>
            {item.highlighted ? (
              <Badge size="xs" variant="filled">
                注目
              </Badge>
            ) : null}
          </Group>
          <Text
            fw={700}
            fz={item.highlighted ? '2rem' : '1.5rem'}
            lh={1.2}
            style={{ fontVariantNumeric: 'tabular-nums' }}
            aria-label={item.label}
          >
            {item.value}
          </Text>
          {item.note ? (
            <Text size="sm" c="dimmed">
              {item.note}
            </Text>
          ) : null}
        </Paper>
      ))}
    </SimpleGrid>
  );
}
