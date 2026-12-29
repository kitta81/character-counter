import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App';
import { SETTINGS_KEY } from './domain/storage';

describe('App', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('タイトルと初期表示（すべて0・ボタン無効）が出る', () => {
    render(<App />);
    expect(screen.getByRole('heading', { name: '文字数カウンター' })).toBeInTheDocument();
    expect(screen.getByLabelText('文字数（空白・改行含む）')).toHaveTextContent('0字');
    expect(screen.getByLabelText('原稿用紙換算（400字詰め）')).toHaveTextContent('0枚');
    expect(screen.getByText(/あと400字で満杯/)).toBeInTheDocument();
    expect(screen.getByLabelText('読了時間の目安')).toHaveTextContent('約0秒');
    expect(screen.getByRole('button', { name: 'コピー' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'クリア' })).toBeDisabled();
  });

  it('入力すると集計がリアルタイムに更新される', async () => {
    const user = userEvent.setup({ delay: null });
    render(<App />);
    await user.type(screen.getByLabelText('テキスト'), 'こんにちは。{enter}Hello world!');
    expect(screen.getByLabelText('文字数（空白・改行含む）')).toHaveTextContent('19字');
    expect(screen.getByLabelText('文字数（空白・改行除く）')).toHaveTextContent('17字');
    expect(screen.getByLabelText('行数')).toHaveTextContent('2行');
    expect(screen.getByLabelText('単語数（英単語・数字）')).toHaveTextContent('2語');
    expect(screen.getByLabelText('文の数')).toHaveTextContent('2文');
    expect(screen.getByLabelText('読了時間の目安')).toHaveTextContent('約2秒');
  });

  it('クリアでテキストと集計が空に戻る', async () => {
    const user = userEvent.setup({ delay: null });
    render(<App />);
    await user.type(screen.getByLabelText('テキスト'), 'abc');
    await user.click(screen.getByRole('button', { name: 'クリア' }));
    expect(screen.getByLabelText('テキスト')).toHaveValue('');
    expect(screen.getByLabelText('文字数（空白・改行含む）')).toHaveTextContent('0字');
  });

  it('コピーでクリップボードに書き込み、完了メッセージが出る', async () => {
    const user = userEvent.setup({ delay: null });
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    });
    render(<App />);
    await user.type(screen.getByLabelText('テキスト'), 'abc');
    await user.click(screen.getByRole('button', { name: 'コピー' }));
    expect(writeText).toHaveBeenCalledWith('abc');
    expect(await screen.findByText('コピーしました')).toBeInTheDocument();
  });

  it('コピーに失敗したら失敗メッセージが出る', async () => {
    const user = userEvent.setup({ delay: null });
    const writeText = vi.fn().mockRejectedValue(new Error('denied'));
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    });
    render(<App />);
    await user.type(screen.getByLabelText('テキスト'), 'abc');
    await user.click(screen.getByRole('button', { name: 'コピー' }));
    expect(await screen.findByText('コピーできませんでした')).toBeInTheDocument();
  });

  it('原稿用紙の字数を200字詰めに変えると換算と保存が更新される', async () => {
    const user = userEvent.setup({ delay: null });
    render(<App />);
    await user.click(screen.getByText('200字詰め'));
    expect(screen.getByLabelText('原稿用紙換算（200字詰め）')).toBeInTheDocument();
    const stored = JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? '{}') as {
      settings: { manuscriptSize: number };
    };
    expect(stored.settings.manuscriptSize).toBe(200);
  });

  it('保存済み設定が復元され、入力テキストは復元されない', () => {
    localStorage.setItem(
      SETTINGS_KEY,
      JSON.stringify({ version: 1, settings: { manuscriptSize: 200 } }),
    );
    render(<App />);
    expect(screen.getByLabelText('原稿用紙換算（200字詰め）')).toBeInTheDocument();
    expect(screen.getByLabelText('テキスト')).toHaveValue('');
  });
  it('空白・改行を除く文字数だけが注目バッジ付きで大きく表示される', async () => {
    const user = userEvent.setup({ delay: null });
    render(<App />);
    expect(screen.getAllByText('注目')).toHaveLength(1);
    const highlighted = screen.getByLabelText('文字数（空白・改行除く）');
    const normal = screen.getByLabelText('文字数（空白・改行含む）');
    expect(highlighted.style.fontSize).not.toBe(normal.style.fontSize);
    await user.type(screen.getByLabelText('テキスト'), 'a b');
    expect(highlighted).toHaveTextContent('2字');
  });
  it('行ごとの文字数一覧が表示される', async () => {
    const user = userEvent.setup({ delay: null });
    render(<App />);
    expect(screen.getByLabelText('行ごとの文字数')).toHaveTextContent('—');
    await user.type(screen.getByLabelText('テキスト'), 'ab{enter}abcd{enter}a');
    expect(screen.getByLabelText('行ごとの文字数')).toHaveTextContent(
      '1行目: 2字、2行目: 4字、3行目: 1字',
    );
  });
  it('平均行長が表示される', async () => {
    const user = userEvent.setup({ delay: null });
    render(<App />);
    expect(screen.getByLabelText('平均行長')).toHaveTextContent('0.0字');
    await user.type(screen.getByLabelText('テキスト'), 'abcd{enter}ab');
    expect(screen.getByLabelText('平均行長')).toHaveTextContent('3.0字');
  });
  it('文字種内訳が表示される', async () => {
    const user = userEvent.setup({ delay: null });
    render(<App />);
    expect(screen.getByLabelText('文字種内訳')).toHaveTextContent(
      'ひらがな0字、カタカナ0字、漢字0字、英数字0字',
    );
    await user.type(screen.getByLabelText('テキスト'), 'あいうアイ漢字ab12');
    expect(screen.getByLabelText('文字種内訳')).toHaveTextContent(
      'ひらがな3字、カタカナ2字、漢字2字、英数字4字',
    );
  });
  it('ひらがな割合が表示される', async () => {
    const user = userEvent.setup({ delay: null });
    render(<App />);
    expect(screen.getByLabelText('ひらがな割合')).toHaveTextContent('0.0%');
    await user.type(screen.getByLabelText('テキスト'), 'あいうアイ漢字ab12');
    expect(screen.getByLabelText('ひらがな割合')).toHaveTextContent('27.3%');
  });
  it('カタカナ割合が表示される', async () => {
    const user = userEvent.setup({ delay: null });
    render(<App />);
    expect(screen.getByLabelText('カタカナ割合')).toHaveTextContent('0.0%');
    await user.type(screen.getByLabelText('テキスト'), 'あいうアイ漢字ab12');
    expect(screen.getByLabelText('カタカナ割合')).toHaveTextContent('18.2%');
  });
  it('漢字割合が表示される', async () => {
    const user = userEvent.setup({ delay: null });
    render(<App />);
    expect(screen.getByLabelText('漢字割合')).toHaveTextContent('0.0%');
    await user.type(screen.getByLabelText('テキスト'), 'あいうアイ漢字ab12');
    expect(screen.getByLabelText('漢字割合')).toHaveTextContent('18.2%');
  });
  it('行数カードに空行数が表示される', async () => {
    const user = userEvent.setup({ delay: null });
    render(<App />);
    expect(screen.getByText(/空行 0行/)).toBeInTheDocument();
    await user.type(screen.getByLabelText('テキスト'), 'ab{enter}{enter}cd');
    expect(screen.getByLabelText('行数')).toHaveTextContent('3行');
    expect(screen.getByText(/空行を除く 2行・空行 1行/)).toBeInTheDocument();
  });
  it('数字の文字数が表示される', async () => {
    const user = userEvent.setup({ delay: null });
    render(<App />);
    expect(screen.getByLabelText('数字の文字数')).toHaveTextContent('0字');
    await user.type(screen.getByLabelText('テキスト'), 'ab12３４');
    expect(screen.getByLabelText('数字の文字数')).toHaveTextContent('4字');
  });
  it('英字の文字数が表示される', async () => {
    const user = userEvent.setup({ delay: null });
    render(<App />);
    expect(screen.getByLabelText('英字の文字数')).toHaveTextContent('0字');
    await user.type(screen.getByLabelText('テキスト'), 'abＡｂ12');
    expect(screen.getByLabelText('英字の文字数')).toHaveTextContent('4字');
  });
  it('改行コードが表示される', async () => {
    const user = userEvent.setup({ delay: null });
    render(<App />);
    expect(screen.getByLabelText('改行コード')).toHaveTextContent('—');
    expect(screen.getByText('改行なし')).toBeInTheDocument();
    await user.type(screen.getByLabelText('テキスト'), 'ab{enter}cd{enter}ef');
    expect(screen.getByLabelText('改行コード')).toHaveTextContent('LF');
    expect(screen.getByText('LF 2件')).toBeInTheDocument();
  });
  it('最も長い行の文字数が表示される', async () => {
    const user = userEvent.setup({ delay: null });
    render(<App />);
    expect(screen.getByLabelText('最も長い行の文字数')).toHaveTextContent('0字');
    await user.type(screen.getByLabelText('テキスト'), 'ab{enter}abcd{enter}a');
    expect(screen.getByLabelText('最も長い行の文字数')).toHaveTextContent('4字');
  });
});

describe('App 原稿用紙の残り文字数', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('入力に応じて残り文字数が更新される', async () => {
    const user = userEvent.setup({ delay: null });
    render(<App />);
    await user.type(screen.getByLabelText('テキスト'), 'あいう');
    expect(screen.getByText(/あと397字で満杯/)).toBeInTheDocument();
  });
});

describe('App 頻出文字トップ5', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('頻出文字が回数付きで表示され、空のときはダッシュになる', async () => {
    const user = userEvent.setup({ delay: null });
    render(<App />);
    expect(screen.getByLabelText('頻出文字トップ5')).toHaveTextContent('—');
    await user.type(screen.getByLabelText('テキスト'), 'あああいいう');
    expect(screen.getByLabelText('頻出文字トップ5')).toHaveTextContent(
      'あ（3回）、い（2回）、う（1回）',
    );
  });
});

describe('App 空白の割合', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('空白の割合が表示される', async () => {
    const user = userEvent.setup({ delay: null });
    render(<App />);
    expect(screen.getByLabelText('空白の割合')).toHaveTextContent('0.0%');
    await user.type(screen.getByLabelText('テキスト'), 'a b c');
    expect(screen.getByLabelText('空白の割合')).toHaveTextContent('40.0%');
  });
});

describe('App 記号の文字数', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('記号の文字数が表示される', async () => {
    const user = userEvent.setup({ delay: null });
    render(<App />);
    expect(screen.getByLabelText('記号の文字数')).toHaveTextContent('0字');
    await user.type(screen.getByLabelText('テキスト'), 'あ。い！');
    expect(screen.getByLabelText('記号の文字数')).toHaveTextContent('2字');
  });
});

describe('App 英字の割合', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('英字の割合が表示される', async () => {
    const user = userEvent.setup({ delay: null });
    render(<App />);
    expect(screen.getByLabelText('英字の割合')).toHaveTextContent('0.0%');
    await user.type(screen.getByLabelText('テキスト'), 'あいうアイ漢字ab12');
    expect(screen.getByLabelText('英字の割合')).toHaveTextContent('18.2%');
  });
});

describe('App 絵文字の文字数', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('絵文字の文字数が表示される', async () => {
    const user = userEvent.setup({ delay: null });
    render(<App />);
    expect(screen.getByLabelText('絵文字の文字数')).toHaveTextContent('0字');
    await user.type(screen.getByLabelText('テキスト'), '😀👍あ');
    expect(screen.getByLabelText('絵文字の文字数')).toHaveTextContent('2字');
  });
});

describe('App 平均文長', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('平均文長が表示される', async () => {
    const user = userEvent.setup({ delay: null });
    render(<App />);
    expect(screen.getByLabelText('平均文長')).toHaveTextContent('0.0字');
    await user.type(screen.getByLabelText('テキスト'), 'あいう。かき。');
    expect(screen.getByLabelText('平均文長')).toHaveTextContent('3.5字');
  });
});

describe('App 数字の割合', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('数字の割合が表示される', async () => {
    const user = userEvent.setup({ delay: null });
    render(<App />);
    expect(screen.getByLabelText('数字の割合')).toHaveTextContent('0.0%');
    await user.type(screen.getByLabelText('テキスト'), 'あいうアイ漢字ab12');
    expect(screen.getByLabelText('数字の割合')).toHaveTextContent('18.2%');
  });
});
