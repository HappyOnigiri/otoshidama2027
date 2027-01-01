# 開発と同期

## 開発環境

Node.js 24 と npm を使う。リポジトリのルートで `make run` を実行し、表示された URL を開く。
初回と package-lock.json の更新後は、起動前に npm ci が走る。ゲームに必要な素材はリポジトリに含まれている。

Vite は起動した作業ツリーの変更を監視し、ブラウザに自動反映する。別の worktree での変更は、
起動元に取り込むと反映される。既定のポートは 5277 で、使用中なら `make run PORT=5278` のように指定する。

## 並行作業

wx codex または wx claude でセッションを分けられる。手動で準備する場合の例を示す。
セッションごとに別のパスを使い、依存とビルド出力は各 worktree 内に持つ。

```sh
git fetch origin
git worktree add --detach ../otoshidama2027-session-a origin/main
cd ../otoshidama2027-session-a
make run PORT=5278
```

## push と同期

コミット後、通常の main と detached のどちらからでも次の順で送る。
競合は双方の変更を確認して解消する。先に他セッションが push したら fetch からやり直す。

```sh
git fetch origin && git rebase origin/main
git push origin HEAD:main
git rev-parse HEAD
```

この SHA で [CI を確認する](/docs/testing.md)。detached から送ったら
`git worktree list` で main を使っている作業ツリーを調べる。

- main の作業ツリーがクリーンで早送りできる場合は、そこで `git pull --ff-only origin main` を実行する。
- どのツリーも main を使っていない場合は、次のコマンドでローカルの main を早送りする。

```sh
git fetch origin refs/heads/main:refs/heads/main
```

最後に `git rev-parse main origin/main` の 2 行が一致するか確認する。
未コミット作業や未送信のコミットがあって同期できない場合は、変更を保持して状況を共有する。
自分のコミットが main に含まれ、作業が残っていないことを確認してから手動の worktree を片付ける。

## 紹介動画の作成

Google Chrome と、H.264（libx264）・AAC 対応の FFmpeg、ffprobe を用意し、
リポジトリのルートで `make introduce-movie` を実行する。
[収録スクリプト](/tools/introduce-movie.ts) が一時ビルドを開き、
ゲーム音付きの縦長動画（1080 × 1920、30 fps）を `tmp/introduce.mp4` に出力する。

サムネイルになる先頭フレームから、フェードが終わったトップ画面を1秒間表示する。
続いて上からマグロ、除夜の鐘、聖剣・初日の出の順に並べ、1.6 秒後に除夜の鐘を選ぶ。
「家がちっちゃいのだ！」が消える直前まで収録し、最終フレームのセリフを確認してから動画を置き換える。
