---
name: backend-development
description: FastAPI のレイヤー構成、依存方向、外部クライアントの寿命とテスト方法を設計・実装・レビューするときに使う。
---

# Backend 開発

- 責務・依存方向・lifespan に関わる変更では [Backend 設計ルール](references/backend-architecture.md) を読む。
- 公開 API の契約を変えた場合は pytest と OpenAPI の生成型を確認する。実行方法は [プロジェクトの検証手順](../dev-workflow/references/verification.md) を参照する。
