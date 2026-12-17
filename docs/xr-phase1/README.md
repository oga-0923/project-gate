# PROJECT GATE：XR・オンラインマルチプレイ統合計画 Phase 1 成果物

作成日：2026-12-17　ブランチ：`integration/xr-multiplayer-phase1`（main へは未マージ）

| 文書 | 内容 |
| --- | --- |
| [REPOSITORY_COMPARISON.md](REPOSITORY_COMPARISON.md) | 旧版 Project_gate と最新版 project-gate のコードレベル比較 |
| [FEATURE_MATRIX.md](FEATURE_MATRIX.md) | 機能ごとの実装状況（両版） |
| [XR_AUDIT.md](XR_AUDIT.md) | WebXR・VR・MR・ハンドトラッキングの実装監査 |
| [ARCHITECTURE.md](ARCHITECTURE.md) | 将来のモジュール構成（11モジュール） |
| [MULTIPLAYER_DESIGN.md](MULTIPLAYER_DESIGN.md) | サーバー権威型オンライン対戦の設計 |
| [DEVELOPMENT_ROADMAP.md](DEVELOPMENT_ROADMAP.md) | 開発ロードマップと工数見積もり |
| [SECURITY_AUDIT.md](SECURITY_AUDIT.md) | セキュリティ監査 |
| [TEST_PLAN.md](TEST_PLAN.md) | テスト計画と今回追加した回帰テスト |

## 状態の表記（全文書共通）

| 記号 | 意味 |
| --- | --- |
| ✅ 実装済み | コードで動作経路を確認した（README の記載だけでは判断していない） |
| 🟡 部分実装 | 一部だけある、または仕組みはあるが目的の体験には足りない |
| ❌ 未実装 | コードが存在しない |
| 🔬 実機検証が必要 | コード上は存在するが、Quest 等の実機でしか確認できない |

「【事実】」はコード・コミット・テスト結果で確認したこと、「【推測】」は根拠からの推定であることを示す。

## 監査対象

| | リポジトリ | 最新コミット | 備考 |
| --- | --- | --- | --- |
| 最新版（正本） | https://github.com/oga-0923/project-gate | `b8ad314`（2026-12-07, Ver.2.11） | 監査基準点にタグ `baseline/v2.11.0` |
| 旧版（台湾開発・技術資産） | https://github.com/oga-0923/Project_gate | `a7bc05f`（2026-10-26, Ver.2.7） | 保全タグ `asset/taiwan-v2.7.0`。内容は一切変更していない |
