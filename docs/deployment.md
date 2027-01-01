# Vercel 公開設定

## 本番デプロイ

本番 URL は [ぶっ飛びお年玉2027](https://melchamoon-otoshidama2027.vercel.app/)。
Vercel CLI 69.1.0 で動作確認。ログイン済みの状態でリポジトリのルートから実行する。

```sh
make deploy
```

現在の作業ツリーの内容を HappyOnigiri の `happyonigiris-projects/melchamoon-otoshidama2027` に公開する。
未コミットの変更も対象になるため、実行前に `git status` で内容を確認する。
チームとプロジェクトをコマンドで指定するため、事前の `vercel link` は不要。

## プロジェクト設定

[vercel.json](/vercel.json) と [Vite 設定](/vite.config.ts) で静的サイトを生成する。
Vercel に接続するときはリポジトリのルートを対象にし、Production Branch は main を指定する。
Node.js 24 で npm ci と npm run build を実行し、dist を配信する。
ゲームの起動に外部サービスの API キーや追加の素材取得は不要。

Vercel CLI を使う場合は最初に `vercel whoami` を実行する。
アカウントが `nodemeld-2236` と異なる場合は操作を止めて報告する。

## 共有画像とアイコン

[共有画像](/public/ogp.jpg) と [favicon](/src/media/images/favicon.png) を使用する。
favicon は HTML に埋め込む。
OGP と X カードの URL はビルド時に VERCEL_PROJECT_PRODUCTION_URL、未設定なら VERCEL_URL から生成する。
独自ドメインを指定する場合や Vercel 以外で公開する場合は、ビルド時に SITE_URL に https から始まる公開 URL を指定する。
どれも未設定のローカル環境ではルート相対パスを使う。

## 公開前の確認

- 公開ビルドに debug.html とデバッグメニューが含まれず、URL の demo 指定も無効なことを確認する。
- npm run build:debug の出力先 dist-debug は開発用。公開ビルドの確認には npm run preview を使う。
- /assets/ 配下のハッシュ付きファイルは長期キャッシュする。同じパスで内容を更新する HTML には適用しない。
- 対象 SHA の [CI](/docs/testing.md) と Vercel のデプロイ状況は個別に確認する。
