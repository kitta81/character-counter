# 文字数カウンター

![coverage](https://img.shields.io/endpoint?url=https%3A%2F%2Fraw.githubusercontent.com%2Fkitta81%2Fcharacter-counter%2Fmetrics%2Fmetrics%2Fbadge.json)

入力したテキストの文字数（空白・改行含む／除く）・行数・段落数・単語数・文の数・UTF-8バイト数・原稿用紙換算をリアルタイムに表示する文字数カウンター。集計はブラウザ内だけで行われ、設定（原稿用紙の字数）だけがブラウザの localStorage に保存される。入力テキストは保存されず、再読み込みで空に戻る。バックエンドはない。

公開先: https://kitta81.github.io/character-counter/

## 開発ルール

開発の進め方・規約は [AGENTS.md](AGENTS.md) にまとめています。作業前に必ず目を通してください。タスク別の手順書は [docs/skills/](docs/skills/) にあります。機能仕様は [docs/spec.md](docs/spec.md)、設計は [docs/design.md](docs/design.md) が正です。

## 開発

最初に依存関係をインストールしてください。

- `npm ci` — 依存関係のインストール（初回のみ）
- `npm run dev` — 開発サーバー
- `npm run typecheck` — 型チェック（tsc）
- `npm test` — テスト（Vitest + React Testing Library）
- `npm run test:coverage` — カバレッジ付きテスト
- `npm run build` — ビルド（`dist/` に出力）
- `npm run test:e2e` — E2Eテスト（Playwright、要ブラウザ）

## 機能

- 文字数（空白・改行含む／空白・改行除く／改行のみ除く）、行ごとの文字数一覧、平均行長、改行コード（LF/CRLF/CR・混在表示）、文字種内訳（ひらがな・カタカナ・漢字・英数字）、数字の文字数（半角・全角）・数字の割合、絵文字の文字数、平均文長、行数（空行を除く行数・空行数も表示）、段落数、単語数（英単語・数字）、文の数、バイト数（UTF-8）をリアルタイム表示
- 原稿用紙換算: 400字詰め／200字詰めを切り替えられ、切り上げ枚数と「約◯枚分」を表示
- コピー／クリアボタン
- 設定だけを localStorage に保存し、再訪時に復元される。入力テキストは保存しない
- 日本語UI、OS連動ダークモード、PWA（ホーム画面に追加可能）

## リリース

- バージョン管理と変更履歴（CHANGELOG）の生成には release-please を使用する（既定の `GITHUB_TOKEN` 方式）
- コミットメッセージの先頭に `feat:`（新機能）、`fix:`（修正）などの種別を付けると、バージョン番号と変更履歴に反映される

## CI/CD

- PR 作成時：GitHub Actions（CI）が型チェック・Lint・カバレッジ付きテスト・ビルド・E2Eテストを実行し、カバレッジレポートをアーティファクトに保存
- README 上部のバッジで最新のカバレッジ（lines）を表示（metrics ブランチの `metrics/badge.json` から自動更新。色は 90%以上で緑、80%以上で黄、それ以下で赤）
- PR 作成時：プレビュー環境が自動で用意され、確認用URLがPRにコメントされる
- main へのマージ時：GitHub Pages（gh-pages ブランチ）へ自動デプロイ
