# このリポジトリ固有の開発手順・規約・PR 運用

汎用 Skill を他プロジェクトでも使い回せるよう、このリポジトリ固有のテンプレート・ラベル・規約・PR 運用をここに集約する。

## 1. Issue テンプレートとラベル運用

GitHub Issue を新規起票する直前に、目的に合うテンプレートを開いて必須項目と既定ラベルを確認し、起票後は GitHub 上の本文とラベルを確認する。

- **バグ報告**: [bug_report.yml](../../../../.github/ISSUE_TEMPLATE/bug_report.yml) — 再現手順、期待する動作、実際の動作を記録する。
- **機能追加・改善要望**: [feature_request.yml](../../../../.github/ISSUE_TEMPLATE/feature_request.yml) — 業務課題と対象範囲、技術メモ、受入条件と根拠を分けて記録する。
- **作業タスク**: [work_item.yml](../../../../.github/ISSUE_TEMPLATE/work_item.yml) — 業務上のゴール、技術方針と成果物、業務・システムの受入条件とテスト案を分けて記録する。分割時は、親 Issue や合意済みの要求を参照する。
- **保全タスク（振る舞い不変）**: [maintenance.yml](../../../../.github/ISSUE_TEMPLATE/maintenance.yml) — 目的を必須とし、変えるもの／変えないもの、保全条件・受入条件（AC）、未決事項、参照先を記録する。
- 既存 Issue を分割または新様式に移行するときは、元の受入条件とテスト案を各 Issue へ対応付け、引き継ぎ漏れを確認する。

### ラベル運用

- リポジトリ定義済みのラベル（`gh label list` で確認。例: `bug` / `enhancement` / `documentation` / `accessibility` / `question` など）から選び、勝手に新しいラベルを作成しない。
- 主たる種別は 1 つ（例: バグなら `bug`、機能追加・改善なら `enhancement`、ドキュメントなら `documentation`）を付ける。
- アクセシビリティに関わる場合は `accessibility`、追加情報が必要なら `question` など、補助ラベルは必要時のみ追加する。
- `.github/ISSUE_TEMPLATE/*.yml` に `labels:` が設定されている場合はそれを必ず付与する。
- 難易度は [難易度ラベルの判定と付与](../../github-issue-workflow/SKILL.md#難易度ラベルの判定と付与) に従い、既存の `difficulty: low`、`difficulty: medium`、`difficulty: high` から選ぶ。
- **精査状態ラベル（`refining` / `ready`）**:
  - 起票時は `refining`（対話精査中）を付与し、振る舞いに影響する未決事項がゼロになり全 AC・範囲外が揃ったら `refining` を外して `ready` へ遷移させる。
  - **`ready` にならないと実装着手しない**。実装中に新たな未決事項や仕様上の反例が見つかった場合は、`ready` を外して `refining` へ差し戻す。

### T3 Code での着手

- `ready` が付いた実装単位を候補にし、受入条件、先行作業、着手承認を確認する。`refining` の Issue、難易度が未確定の Issue、先行作業が完了していない Issue を実行対象から外す。自動着手を設定する場合も、親 Issue は対象から外す。

## 2. コードレビュー時に渡すプロジェクト固有情報

`code-review` Skill を実行する際は、汎用観点に加えて以下のプロジェクト固有コンテキストを渡す。

- **機械検出済みの静的検査（`pnpm check`）**: Biome / Ruff / mypy / `import-linter` / `check:deps` / `check:paths` / `check:frontend-boundaries` / `check:api-types` で機械検出できる項目は繰り返さず、静的ツールが拾えない観点に集中する。
- **適用すべきリポジトリ規約**: [変更領域別の Skill 選択表](../SKILL.md#変更領域別の-skill-選択表オンデマンド読込) に従い、差分に該当する Skill と規約をレビューの入力に追加する。

## 3. PR 提出・Stacked PR・CI 確認の手順

- push の明示的な依頼・承認を受けた作業単位は、実装・検証・コミットが完了した時点で対応する作業ブランチを push し、PR を提出または更新する。
- push 前に `pnpm check` と対象ブランチを確認し、`git push <remote> <branch>` のように対象を明示する。
- 提出前にベースブランチとの差分を確認し、担当 Issue の成果物と検証だけを含める。他のサブ Issue の差分が混ざっていたら、担当ブランチへ分ける。サブ Issue や Stacked PR に分割する場合でも、各 PR が単独で既定ブランチにマージされた時点で既存ルートや既存機能の契約が壊れない状態を保つ。
- PR のベースは原則として既定ブランチ（`main`）とする。本文に担当 Issue、変更内容、受入条件ごとの検証結果と未確認の範囲を記す。既定ブランチ向けの PR は `Closes #番号` で担当 Issue に紐付ける。親 Issue は関連先として記載し、全体の完了は親 Issue で判定する。
- 未マージの先行 PR に依存する場合は、そのブランチをベースとする PR を使ってよい。本文に先行 PR と担当 Issue を明記する。先行 PR のマージ後にベースを既定ブランチに切り替え、差分と `Closes #番号` による紐付けを確認する。
- 既存 PR 本文を更新する際、`gh pr edit` が GraphQL エラー（旧 Projects `projectCards` 廃止等）で失敗する場合は REST API（`gh api --method PATCH repos/<owner>/<repo>/pulls/<number> -F body=@<file>`）で更新し、コマンド成功と本文反映を確認する（`gh issue view` が同様の GraphQL エラーを出す場合も `gh api repos/<owner>/<repo>/issues/<number>` を用いる）。
- `gh issue create --body-file` や `gh pr create --body-file`、REST API 更新で使う一時本文ファイルは、リポジトリ作業ツリー外（スクラッチディレクトリ等）に作成し、`pnpm check:paths` 違反や未追跡ファイル混入を防ぐ。
- Stacked PR の先行ブランチに修正が入った場合は、force-push を避け、先行ブランチを後続ブランチにマージして同期する。後続 PR のベースに対する差分が担当範囲だけであることを確認し、影響する検証を再実行してから後続ブランチを push する。
- PR 作成後に対象 Issue・ベース・差分を確認する。PR 作成後と PR ブランチへの追加 push 後は、そのコミットの CI を `gh pr checks <番号> --watch` などで確認する。失敗または実行待ちのチェックがあれば、対応が必要なものと結果を記録する。
- PR 作成後や追加 push 後は、CI の確認直後にもレビューコメントと提出済みレビューを読み返し、その間に届いた指摘を確認する。
- **Stacked PR の順次マージ手順**:
  - 先行 PR と後続 PR を順にマージするときは、必ず既定ブランチ（`main`）をベースとする PR に切り替えてからマージする（旧作業ブランチ向けのままマージしない）。
  - Stacked PR の履歴整合を保つためリポジトリで許可されている場合は履歴が残るマージコミット（`--merge`）を使い、1 件マージするごとに次の PR のベースを `main` へ切り替え、`mergeStateStatus: CLEAN`・CI 全通過・PR 本文の `Closes #番号` 確定を確認してから次をマージする。
  - マージ完了後は対象 Issue が `closed` になっているか確認し、親 Issue は配下の全サブ Issue が `main` へ反映・クローズされたことを確認してから閉じる。
