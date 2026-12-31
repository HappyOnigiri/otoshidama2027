# 開発と同期

## 開発環境

Node.js 24 と npm を使う。依存は npm ci で導入し、npm run dev が出力した URL を開く。
ゲームに必要な素材はリポジトリに含まれている。開発サーバーは使用中のポートを避ける。

## 並行作業

wx codex または wx claude でセッションを分けられる。手動で準備する場合の例を示す。
セッションごとに別のパスを使い、依存とビルド出力は各 worktree 内に持つ。

```sh
git fetch origin
git worktree add --detach ../otoshidama2027-session-a origin/main
cd ../otoshidama2027-session-a
npm ci
npm run dev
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
