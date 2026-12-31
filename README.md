# めるちゃものぶっ飛びお年玉

3 つの武器から 1 つ選び、めるちゃもを飛ばして厄払い。飛距離に応じたゲーム内のお年玉がもらえる、最長 30 秒の運試しゲームです。

## 開発

Node.js 24 と npm を使います。画像・音源・書体は同梱しています。

```sh
npm ci
npm run dev
```

ターミナルに出た URL で開きます。開発時は D キーか /debug.html から武器と到達点を指定できます。お試しのプレイは最高記録に含めません。

| コマンド            | 用途                                |
| ------------------- | ----------------------------------- |
| npm run build       | 公開用の dist を生成                |
| npm run preview     | 公開ビルドをローカルで表示          |
| npm run build:debug | デバッグ用の dist-debug を生成      |
| npm run check:lines | 手書きファイルの 1,000 行上限を確認 |

### 並行開発

main に直接 push します。各セッションで wx codex や wx claude を使うか、次の例のように作業場所を分けます。別セッションではパスを変えてください。

```sh
git fetch origin
git worktree add --detach ../otoshidama2027-session-a origin/main
cd ../otoshidama2027-session-a
npm ci
npm run dev
```

Vite は使用中の開発ポートを避けます。コミット後の同期手順と CI の確認方針は [開発ルール](AGENTS.md) にあります。

## 検証

main への push ごとに GitHub Actions で 4 ジョブが同時に開始できます。

| ジョブ     | 検査内容                                           |
| ---------- | -------------------------------------------------- |
| sources    | 行数、TypeScript の型、フォーマット                |
| logic      | 演出時間、抽選、金額、カメラ制御、行数の境界       |
| production | 公開ビルド、スマホ幅、Chrome での通常プレイと保存  |
| debug      | デバッグビルド、PC 幅、Chrome での宇宙の彼方と失速 |

ブラウザテストは npm run e2e から対象のビルドを作り、空きポートの一時サーバーで実行します。
Chrome と仮想時計を使い、演出上の要所を順に進めます。
ローカルで特定のケースを調べるときは、例えば npm run e2e -- --project=debug を使います。

## Vercel

このリポジトリのルートを Vite プロジェクトとして取り込み、Production Branch に main を指定します。
vercel.json の設定で npm ci と npm run build を実行し、dist を配信します。
外部サービスの API キーや素材取得用の秘密情報は不要です。

## コードと素材

- [抽選・配当・演出時刻](src/rules.ts) と [速度・カメラ](src/physics.ts) は DOM に依存しません。
- [進行](src/main.ts) から [家屋](src/house.ts)、[飛行](src/rush.ts)、
  [上空](src/stratosphere.ts)、[結果](src/scenes.ts) の描画を呼び出します。
- [素材一覧](src/media.ts) に配信用画像と音源、[書体](src/fonts.css) に日本語用のサブセットを登録しています。
  表示文字を追加したら収録字形を確認してください。
- フォントは Dela Gothic One、Noto Sans JP、Noto Serif JP を使っています。
  [各書体のライセンス](public/licenses) を配信物に含めています。
