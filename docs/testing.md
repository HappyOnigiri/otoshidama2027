# テストと CI

[ワークフロー](/.github/workflows/ci.yml) は main への push と手動実行に対応する。
各ジョブは他のジョブの完了を待たずに開始できる。別の push や他ジョブの失敗で検査を取り消さない。

| ジョブ     | 検査内容                                                     |
| ---------- | ------------------------------------------------------------ |
| sources    | ファイルの行数、TypeScript の型、Prettier                    |
| logic      | 抽選、金額、演出時間、カメラ制御、行数の境界、文書索引       |
| production | 公開ビルド、スマホ幅、通常プレイ、投稿文・画像保存・最高記録 |
| debug      | デバッグビルド、PC 幅、宇宙の彼方と失速、設定の維持          |

## 変更ごとの確認

- 抽選と時間は [ゲームのテスト](/test/game.test.ts) で確認する。
  全到達点で距離の両端を検査し、固定シードでも金額が逆戻りしないことを確認する。
- [ブラウザテスト](/e2e/game.spec.ts) は対象ビルドを作り、空きポートで一時配信する。
  Chrome の仮想時計で演出の要所まで進める。音の聞こえ方や実時間の滑らかさは別途実再生で判断する。
- [行数検査](/tools/check-lines.ts) は追跡対象と無視されていない新規ファイルを調べる。
  自動生成の package-lock.json、バイナリ、シンボリックリンクは対象外。
  境界は [行数のテスト](/test/lines.test.ts) にある。
- [文書のテスト](/test/docs.test.ts) は docs/ の各 Markdown が [索引](/AGENTS.md) にあることと、索引のリンク先を確認する。

## 失敗の調査

push 直後の HEAD で実行を探す。HEAD が変わった場合は記録した SHA を使う。
実行がまだ登録されていなければ、一覧に出るまで待ってから確認する。

```sh
sha=$(git rev-parse HEAD)
run_id=$(gh run list --commit "$sha" --workflow ci.yml --event push \
  --json databaseId --jq '.[0].databaseId')
gh run watch "$run_id" --exit-status || gh run view "$run_id" --log-failed
```

ローカルで再現が必要な場合は、該当ジョブに絞る。
ブラウザテストには Google Chrome が必要。例えばデバッグ版は次のコマンドで調べられる。

```sh
npm run e2e -- --project=debug
```

行数は npm run check:lines、型は npm run typecheck で個別に調べられる。

## スマホ幅での飛行の性能測定

次のコマンドでマグロを選び、宇宙の彼方まで実時間で 2 回再生する。通常の CI では実行しない。

```sh
MEASURE_FLIGHT=1 npm run e2e -- --project=debug -g 性能測定 --repeat-each=2 --workers=1
```

Chrome の表示領域は 390 × 844、端末ピクセル比は 2.75。武器選択の直前から CPU を 6 倍に減速する。
変更前後は同じマシンで他の負荷を抑えて比較する。特定のスマホの速度を再現する設定ではない。

- 飛行中の requestAnimationFrame のコールバック時間と呼び出し間隔を、全体と 3 秒ごとに表示する。
  最後のコールバックはリザルトへの切り替えを含むため、個別にも表示する。
- 25ms は 60Hz での 1.5 フレーム分。これを超えた間隔の数を遅れの目安にする。
  GPU の処理時間やディスプレイに実際に表示されたフレーム数は測れない。
