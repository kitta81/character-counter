import { Badge, Group, Paper, SimpleGrid, Text } from '@mantine/core';
import type { ManuscriptSize, TextStats } from '../domain/types';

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
    { label: '行数', value: `${stats.lines}行`, note: `空行を除く ${stats.nonEmptyLines}行` },
    { label: '段落数', value: `${stats.paragraphs}段落` },
    { label: '単語数（英単語・数字）', value: `${stats.words}語` },
    { label: '文の数', value: `${stats.sentences}文` },
    { label: 'バイト数（UTF-8）', value: `${stats.bytes}バイト` },
    {
      label: `原稿用紙換算（${manuscriptSize}字詰め）`,
      value: `${stats.manuscriptSheets}枚`,
      note: `約${stats.manuscriptSheetsExact.toFixed(2)}枚分`,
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
          style={
            item.highlighted
              ? { borderWidth: 2, borderColor: 'var(--mantine-color-blue-6)' }
              : undefined
          }
        >
          <Group gap="xs" wrap="nowrap">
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
            style={{
              fontSize: item.highlighted ? '2rem' : '1.5rem',
              lineHeight: 1.2,
              fontVariantNumeric: 'tabular-nums',
            }}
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
