# 開発ルール

## main へ直接 push

- 通常は main で作業する。作業ブランチと PR は作らない。
- 並行作業は各セッションを独立した detached worktree で開始する。wx codex または wx claude が使える。
- 手動の例は README 参照。依存とビルド出力は worktree ごとに分ける。
- 作業の区切りでコミットし、push の直前に `git fetch origin && git rebase origin/main`。
- 続いて `git push origin HEAD:main` を実行する。
- 他セッションが先に push したら fetch と rebase からやり直す。force push 禁止。
- push した SHA を記録し、その SHA の CI が完了するまで確認する。失敗したら原因を調べて最新の main に修正を積み、再度確認する。
- 先行 CI をキャンセルしない。
- detached から push 後は `git worktree list` で main の場所を確認する。
- クリーンで早送り可能な場合だけ、そこで `git pull --ff-only origin main`。
- main が未使用なら `git fetch origin refs/heads/main:refs/heads/main`。
- main と origin/main の SHA を確認し、未保存・未送信の作業は保持する。

## 検証とゲーム

- 静的検査、全件テスト、ビルド、ブラウザ検証は GitHub Actions が担当する。
- ローカルでは変更に直接関係する確認に絞る。ブラウザテストは `npm run e2e` から起動する。
- 空行・コメントを含め手書きのファイルは上限 1,000 行。肥大化する前に責務で分割する。
- 武器選択からリザルトへの遷移まで最長 30 秒。デバッグ・通常プレイの演出は共通化する。武器は見た目・音・回転だけを変え、到達率と配当は共通にする。
- 画像・音・書体は起動時に準備する。ゲーム中の遅延読み込みを避ける。配信用素材だけを src/media に入れ、原本、未使用案、認証情報は公開リポジトリに置かない。
- 通常ビルドはデバッグ操作と到達点の指定を無効にする。Vercel は dist を配信する。
