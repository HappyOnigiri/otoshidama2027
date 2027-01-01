# ぶっ飛びお年玉2027

[![ぶっ飛びお年玉2027のロゴと、お年玉袋を持つめるちゃも](/public/ogp.jpg)](https://melchamoon-otoshidama2027.vercel.app/)

[ブラウザで遊ぶ](https://melchamoon-otoshidama2027.vercel.app/)

3 つの武器から 1 つ選び、めるちゃもを飛ばして厄払い。飛距離に応じたゲーム内のお年玉がもらえる、最長 30 秒の運試しゲームです。

## 起動

Node.js 24 と npm を使います。画像、音源、書体は同梱しています。

```sh
make run
```

ターミナルに表示された URL を開きます。開発時は D キーか /debug.html から武器と到達点を指定できます。

## 紹介動画

`make introduce-movie` で除夜の鐘を選ぶ動画を作成できます。[必要なツールと出力先](/docs/development.md#紹介動画の作成)を参照してください。

## 開発資料

[開発ルールとドキュメント索引](/AGENTS.md) に、並行開発、ゲーム仕様、CI、Vercel の手順をまとめています。
