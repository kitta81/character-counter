# 文字数カウンター 設計書

この文書は、文字数カウンターの設計・構成の「正」である。機能の振る舞いについては [spec.md](spec.md)、開発のルールと手順については [AGENTS.md](../AGENTS.md) と [docs/skills/](skills/) を参照。

## 1. 全体構成

- シングルページアプリケーション（SPA）。ビルド成果物は静的ファイルのみで、GitHub Pages（`/character-counter/`）から配信される。バックエンドはない
- React + Vite + TypeScript。UIは Mantine。独自CSSは持たない
- 保存するのは設定（原稿用紙の字数）のみで、localStorage に置く。入力テキストは保存しない。外部サービスとの通信は行わない
- PWA対応（vite-plugin-pwa、自動更新）

| ファイル                       | 主な公開物                                         | 役割                                                           |
| ------------------------------ | -------------------------------------------------- | -------------------------------------------------------------- |
| `src/domain/types.ts`          | `ManuscriptSize` / `CounterSettings` / `TextStats` | 型の定義                                                       |
| `src/domain/logic.ts`          | `countText` / `normalizeSettings`                  | 集計と設定正規化の純粋関数                                     |
| `src/domain/storage.ts`        | `loadSettings` / `saveSettings`                    | localStorage への設定の保存・読み込みと、壊れたデータの防御    |
| `src/components/StatsGrid.tsx` | `StatsGrid`                                        | 集計結果の一覧表示                                             |
| `src/App.tsx`                  | `App` コンポーネント                               | 組み立て専用。テキスト・設定の状態と保存の同期、コピー／クリア |
| `src/main.tsx`                 | —                                                  | エントリポイント                                               |

## 2. 集計の仕組み

- 集計は純粋関数 `countText(text, manuscriptSize)` で行い、入力や設定が変わるたびに `useMemo` で再計算する。派生状態は持たない
- 文字数は `Array.from(text).length`（コードポイント単位）。空白除くは空白文字（`\s`、全角スペース含む）を除いて数える
- 行・段落は CRLF・CR・LF のいずれも改行として分割する。最も長い行の文字数は、分割した各行のコードポイント数の最大値（空テキストは0）。段落は空行（空白だけの行を含む）区切り
- 単語は英字・数字のまとまりを正規表現で数え、アポストロフィ・ハイフンでつながる語は1語とする。文は 。！？.!? の連続を1区切りとして数える
- バイト数は `TextEncoder` による UTF-8 エンコード長
- 「文字数（空白・改行除く）」は `StatsGrid` の項目に `highlighted` を付けて強調表示する（太い枠・大きめの数値・「注目」バッジ）。集計値自体は他の項目と同じ `countText` の結果で、表示だけの違い
- 読了時間の目安は「空白・改行を除く文字数 ÷ 600字/分」を秒に切り上げて返し（空は0）、表示側で分秒に整形する
- 原稿用紙換算は「改行を除いた文字数 ÷ 1枚あたり字数」の切り上げ枚数と、小数第2位までの枚数を返す。空テキストは0。あわせて現在の枚が満杯になるまでの残り文字数も返す（空は1枚分、ちょうど満杯は0）

## 3. 状態と更新

- 設定は React の state で持ち、初期値は localStorage から読み込む。設定が変わるたびに保存する（`useEffect`）
- 入力テキストは `App` の state で持ち、保存しない。再読み込みで空に戻るのが仕様（spec.md「保存仕様」）
- コピーは `navigator.clipboard.writeText` を使い、成功／失敗を画面に表示する。入力が変わったら結果表示を消す

## 4. 保存

- キーは `character-counter-settings`、形式は `{ version: 1, settings }`（`SCHEMA_VERSION = 1`）
- 入力テキストは保存しない
- 読み込みは防御的に行う: 壊れたJSON・未知のバージョン・settings がオブジェクトでない場合は既定値、未知の設定値は `normalizeSettings` で既定値に寄せる
- 保存に失敗しても（容量超過等）集計自体は続けられるよう、例外は握りつぶす

## 5. テスト

- ロジック（各集計の数え方・改行の種類・原稿用紙換算・設定の正規化）と保存（往復・壊れたデータ・正規化・保存失敗）は単体テストで検証する
- 画面は React Testing Library で、初期表示・入力による集計更新・コピー成功／失敗・クリア・設定変更と保存・設定復元（テキストは戻らないこと）を検証する
- E2E（Playwright）はタイトル・初期表示と、入力による集計更新、設定の再読み込み後の復元（テキストは戻らないこと）、クリアを確認する

## 6. テンプレートとしての利用

- このリポジトリは todo-app テンプレート由来の系譜で、stopwatch を土台に生成した。生成手順と差し替えチェックリストは [template.md](template.md) を参照
- TypeScript はサイドバイサイド構成（`typescript` の実体は互換パッケージ @typescript/typescript6、TS 7 本体は @typescript/native の alias）。typescript-eslint が TS 7.1 以降の API に対応したら alias を外して通常の typescript@^7 に戻す
