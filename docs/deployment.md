# Vercel 公開設定

## プロジェクト設定

[vercel.json](/vercel.json) と [Vite 設定](/vite.config.ts) で静的サイトを生成する。
Vercel に接続するときはリポジトリのルートを対象にし、Production Branch は main を指定する。
Node.js 24 で npm ci と npm run build を実行し、dist を配信する。
ゲームの起動に外部サービスの API キーや追加の素材取得は不要。

Vercel CLI を使う場合は最初に `vercel whoami` を実行する。
アカウントが `nodemeld-2236` と異なる場合は操作を止めて報告する。

## 公開前の確認

- 公開ビルドに debug.html とデバッグメニューが含まれず、URL の demo 指定も無効なことを確認する。
- npm run build:debug の出力先 dist-debug は開発用。公開ビルドの確認には npm run preview を使う。
- /assets/ 配下のハッシュ付きファイルは長期キャッシュする。同じパスで内容を更新する HTML には適用しない。
- 対象 SHA の [CI](/docs/testing.md) と Vercel のデプロイ状況は個別に確認する。
