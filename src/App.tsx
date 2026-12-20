import {
  Button,
  Container,
  Group,
  MantineProvider,
  SegmentedControl,
  Stack,
  Text,
  Textarea,
  Title,
} from '@mantine/core';
import { useEffect, useMemo, useState } from 'react';
import { StatsGrid } from './components/StatsGrid';
import { countText } from './domain/logic';
import { loadSettings, saveSettings } from './domain/storage';
import type { CounterSettings, ManuscriptSize } from './domain/types';

export default function App() {
  const [settings, setSettings] = useState<CounterSettings>(() => loadSettings());
  const [text, setText] = useState('');
  const [copyMessage, setCopyMessage] = useState('');

  useEffect(() => {
    saveSettings(settings);
  }, [settings]);

  const stats = useMemo(
    () => countText(text, settings.manuscriptSize),
    [text, settings.manuscriptSize],
  );

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopyMessage('コピーしました');
    } catch {
      setCopyMessage('コピーできませんでした');
    }
  }

  function handleClear() {
    setText('');
    setCopyMessage('');
  }

  return (
    <MantineProvider defaultColorScheme="auto">
      <Container size="sm" py="xl">
        <Stack gap="lg">
          <div>
            <Title order={1}>文字数カウンター</Title>
            <Text c="dimmed">
              入力したテキストの文字数・行数・単語数・バイト数・原稿用紙換算・読了時間の目安をリアルタイムに表示します。集計はブラウザ内だけで行われ、入力テキストは保存されません。設定だけが保存されます。
            </Text>
          </div>

          <Textarea
            label="テキスト"
            aria-label="テキスト"
            placeholder="ここにテキストを入力または貼り付けてください"
            rows={10}
            value={text}
            onChange={(event) => {
              setText(event.currentTarget.value);
              setCopyMessage('');
            }}
          />

          <Group grow>
            <Button variant="light" onClick={handleCopy} disabled={text === ''}>
              コピー
            </Button>
            <Button variant="default" onClick={handleClear} disabled={text === ''}>
              クリア
            </Button>
          </Group>
          {copyMessage ? (
            <Text c="dimmed" aria-live="polite">
              {copyMessage}
            </Text>
          ) : null}

          <div>
            <Text size="sm" fw={500} mb={4}>
              原稿用紙の字数
            </Text>
            <SegmentedControl
              aria-label="原稿用紙の字数"
              fullWidth
              value={String(settings.manuscriptSize)}
              onChange={(value) => setSettings({ manuscriptSize: Number(value) as ManuscriptSize })}
              data={[
                { value: '400', label: '400字詰め' },
                { value: '200', label: '200字詰め' },
              ]}
            />
          </div>

          <StatsGrid stats={stats} manuscriptSize={settings.manuscriptSize} />
        </Stack>
      </Container>
    </MantineProvider>
  );
}
