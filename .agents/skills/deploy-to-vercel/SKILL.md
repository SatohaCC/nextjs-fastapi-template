---
name: deploy-to-vercel
description: Vercel へのデプロイを依頼されたときに使う。対話認証と CI などのトークン認証を扱い、対象プロジェクト・環境を確認してデプロイ結果を検証する。
---

# Vercel にデプロイする

## 1. 対象と認証を確認する

- このテンプレートではリポジトリのルートを使い、Vercel Services が Frontend と Backend を同じプロジェクトに配置する。設定とプレビューの確認操作は [README の Vercel セクション](../../../README.md#vercel) を参照する。
- デプロイするディレクトリ、チーム、Vercel プロジェクト、環境を特定する。環境の既定は Preview とし、Production は明示された場合に選ぶ。アップロード対象に機密ファイルが含まれないことと、デプロイ先の公開範囲を確認する。
- 対話認証では `vercel whoami` で現在の主体を確認し、必要なら `vercel login` で認証する。トークン認証では `VERCEL_TOKEN` をサポートする CLI を使い、認可された秘密管理元からデプロイ用プロセスの環境に注入する。同じ環境で `vercel whoami` を実行して意図した主体か確認する。[CLI の認証オプション](https://vercel.com/docs/cli/global-options#token)
- トークンの確認は設定の有無にとどめる。値をチャット、コマンド引数、トレース、ログ、リポジトリに出力しない。認証に失敗したら、トークンの有効性と対象チームへの権限を確認する。
- `.vercel/project.json` または `.vercel/repo.json` があれば、対象ディレクトリが結び付くプロジェクトと組織を確認する。CI では `VERCEL_ORG_ID` と `VERCEL_PROJECT_ID` を揃えるとリンク操作を省ける。複数の指定方法を併用する場合は優先順位を確認し、意図するプロジェクトに揃える。未リンクで既存プロジェクトに結び付ける必要があれば、確定済みのプロジェクトとチームを指定して `vercel link` を使う。[プロジェクトの指定方法](https://vercel.com/docs/cli/global-options#project) · [vercel link](https://vercel.com/docs/cli/link)

## 2. 確認した環境へデプロイする

対象が Git 連携済みで、対象コミットの push が承認され、ブランチと環境の対応を確認できている場合はリポジトリの Git 手順で対象ブランチを push する。対象コミットの GitHub チェックまたは Vercel ダッシュボードでデプロイ ID または URL を特定する。

CLI を使う場合は、リンク済みディレクトリまたは環境変数で対象を指定したディレクトリから、該当するコマンドを実行する。チームのプロジェクトには `--scope <team-slug>` を付ける。

| 確認した環境 | コマンド |
| --- | --- |
| Preview | `vercel deploy --no-wait` |
| 指定されたカスタム環境 | `vercel deploy --environment=<environment-name> --no-wait` |
| 明示された Production | `vercel deploy --prod --no-wait` |

認証エラーが出た場合は、対象プロジェクトで使える認証を確立してから再実行する。公開できるサンプルの一時公開を依頼された場合は、未認証・未リンクのローカル環境で `vercel deploy --temporary` を使える。対象は一時 Production 環境になる。[vercel deploy](https://vercel.com/docs/cli/deploy#temporary)

## 3. 結果を確認する

- 今回返った ID または URL で `vercel inspect <deployment-id-or-url> --wait` を実行する。対象のプロジェクト、環境、ビルド結果を照合する。処理中なら同じ ID で確認を続け、失敗時は同じデプロイのビルドログを調べる。[vercel inspect](https://vercel.com/docs/cli/inspect)
- 報告には確認した環境、結果、共有が許されたデプロイ URL を記す。一時デプロイでは有効期限も記す。所有権取得用リンクやアクセス用の秘密は公開する報告に含めない。
- 環境変数やドメインの作業も依頼された場合は、対象環境・プロジェクトを確認して個別の CLI リファレンスを使う。[環境変数](https://vercel.com/docs/cli/env) · [ドメイン](https://vercel.com/docs/cli/domains)

## 4. 段階リリースと復旧の確認

- このテンプレートの FastAPI は起動時に SQLite に接続する。使い捨ての Preview では `DATABASE_PATH=:memory:` を設定し、基本画面、`/api/health`、エラーの JSON 形式を確認する。デプロイ先で永続化が必要な場合は、永続ストアに対応するアダプターとスキーマ運用を先に用意する。[Vercel Functions のファイルシステム](https://vercel.com/docs/functions/runtimes#file-system-support)
- Production への反映時は、直前の正常なデプロイ ID と復旧方法を把握しておく。反映後に 5xx とリクエスト ID を確認し、異常時はデプロイの巻き戻しと DB の互換性を併せて判断する。[Vercel Instant Rollback](https://vercel.com/docs/instant-rollback)
