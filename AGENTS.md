# プロジェクトの作業ルール

複数工程や変更を伴う開発は [dev-workflow Skill](.agents/skills/dev-workflow/SKILL.md) を入口とし、適用する Skill が明らかなら同時に読む。参照・要約など単発の作業は該当する Skill を直接読んでよい。プロジェクト固有手順が必要な場合は、[Issue・PR・レビュー](.agents/skills/dev-workflow/references/project-context.md)、[検証](.agents/skills/dev-workflow/references/verification.md)、[コミット前のリンター化判断](.agents/skills/dev-workflow/references/lint-review-gate.md) のうち該当する手順も読む。

## 開発作業

- 開発作業は Issue で追跡する。作業が1単位ならその Issue で実装・検証・PR を行う。個別に完了・レビューできる作業が複数ある場合は、作業単位でサブ Issue に分け、それぞれの PR を提出する。すでに対象のサブ Issue がある場合は再利用する。
- 開発依頼には、このリポジトリでの Issue の起票、分割時の親子の紐付け、作業単位ごとの PR 作成を含む。
- GitHub Issue を新規起票する直前に、[github-issue-workflow Skill](.agents/skills/github-issue-workflow/SKILL.md) と該当する `.github/ISSUE_TEMPLATE/*.yml` を開く。起票コマンドを実行する前に、本文の必須項目と適用する既定ラベルを確認する。起票後は GitHub 上の本文とラベルを確認する。直接の起票依頼と開発作業に伴う起票の両方に適用する。
- 分割した作業は、実装前に受入条件とテストケース案を提示し、着手対象を確認する。push の承認済みの作業単位は検証後に個別 PR を提出する。PR の作成・更新後は CI とレビュー指摘を確認する。

## Git・コミット

- 作業前に `git status`・`git diff` で既存のユーザー変更を確認し、依頼された作業範囲と区別する。`git checkout --` / `git reset --hard` / `git clean` 等で既存変更を消去したりエラーを隠蔽したりしない。
- `git push` はユーザーから明示的に依頼・承認された場合のみ実行する。push 前に `pnpm check` と対象ブランチを確認し、`git push <remote> <branch>` のように対象を明示する。
- コミット実行前、またはコミットメッセージの作成・修正（案のみを含む）を行う前に、必ず [git-commit Skill](.agents/skills/git-commit/SKILL.md) を読み、適用する。メッセージは **Conventional Commits 1.0.0 形式で、説明を日本語** にする。
