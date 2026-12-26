import { expect, test } from '@playwright/test';

test('タイトルと初期表示（0字）が表示される', async ({ page }) => {
  await page.goto('./');
  await expect(page.getByRole('heading', { name: '文字数カウンター' })).toBeVisible();
  await expect(page.getByLabel('文字数（空白・改行含む）', { exact: true })).toHaveText('0字');
  await expect(page.getByRole('button', { name: 'クリア', exact: true })).toBeDisabled();
});

test('入力で集計が更新され、設定は再読み込みしても残る（テキストは残らない）', async ({ page }) => {
  await page.goto('./');
  await page.getByLabel('テキスト', { exact: true }).fill('こんにちは。\nHello world!');
  await expect(page.getByLabel('文字数（空白・改行含む）', { exact: true })).toHaveText('19字');
  await expect(page.getByLabel('行数', { exact: true })).toHaveText('2行');
  await expect(page.getByLabel('改行コード', { exact: true })).toHaveText('LF');
  await expect(page.getByLabel('単語数（英単語・数字）', { exact: true })).toHaveText('2語');
  await expect(page.getByLabel('読了時間の目安', { exact: true })).toHaveText('約2秒');

  await page.getByText('200字詰め').click();
  await page.reload();
  await expect(page.getByLabel('原稿用紙換算（200字詰め）', { exact: true })).toHaveText('0枚');
  await expect(page.getByLabel('テキスト', { exact: true })).toHaveValue('');
});

test('クリアでテキストが空になる', async ({ page }) => {
  await page.goto('./');
  await page.getByLabel('テキスト', { exact: true }).fill('abc');
  await page.getByRole('button', { name: 'クリア', exact: true }).click();
  await expect(page.getByLabel('テキスト', { exact: true })).toHaveValue('');
  await expect(page.getByLabel('文字数（空白・改行含む）', { exact: true })).toHaveText('0字');
});
