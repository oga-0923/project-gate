# REPOSITORY_COMPARISON：旧版 Project_gate と最新版 project-gate の比較

状態の表記：✅実装済み / 🟡部分実装 / ❌未実装 / 🔬実機検証が必要（[README](README.md) 参照）

## 1. 結論

- 【事実】最新版 project-gate の最初のコミット `3a72e7d` は「Release PROJECT GATE web version 2.7.0」。旧版の最終版も Ver.2.7.0（`APP_VERSION = '2.7.0'`）。最新版は旧版 2.7 から分岐し、2.8〜2.11 を積み増したもの。
- 【事実】`diff` の結果、旧版 `index.html`（3,951行）にあって最新版（4,612行）で消えた行は 655 行。そのうち大半は多言語データ行（6言語→12言語への書き換え）で、残りは以下の小さな改修のみ（§4）。
- 【事実】**VR/MR（WebXR）モジュール（旧版 3679〜3798行 / 最新版 4340〜4459行）は 1 文字も違わない。**旧版にしか存在しない XR 機能は無い。
- 【事実】カード定義・ルール設定（`CONFIG`・`CARDS`・`STARTER`、旧版 532〜636行 / 最新版 599〜703行）も完全一致。
- 【事実】セーブデータのキー `gate.save.v1` と構造は共通。最新版は `settings.bgm` / `settings.sfx` を追加しただけで、旧版のセーブはそのまま読める。
- したがって「旧版から抽出して移植すべき XR コード」は無い。旧版から再利用価値があるのは **開発用ビルドの仕組み（dev.html と tools/build_release.py）・更新履歴・2D 試作** の 3 点（§5）。

## 2. ファイル構成

| 区分 | 旧版 Project_gate（12ファイル） | 最新版 project-gate（44ファイル＋今回の追加） |
| --- | --- | --- |
| ゲーム本体 | `index.html`（自動生成・release）、`dev.html`（開発用・編集元） | `index.html`（単一ファイル、`BUILD='release'` 固定） |
| ビルド | `tools/build_release.py`（dev→release 変換） | なし（ビルド工程なし） |
| PWA | `manifest.webmanifest`、`sw.js`、`icons/` | `manifest.json`、`sw.js`、`icon-*.png`、`icon.svg` |
| 旧試作 | `legacy/project-gate-2d.html`（2D版、31KB） | なし |
| 音源 | なし（効果音は合成） | `sounds/*.json` 18 楽器（FluidR3 GM 抜粋）、`CREDITS.txt` |
| サーバー | なし | `supabase/`（DB マイグレーション3本、Edge Functions 3本） |
| 法務ページ | なし | `legal/`（特商法・利用規約・プライバシー・資金決済法表示、多言語） |
| 文書 | `README.md`、`CHANGELOG.md` | `README.md`、`SETUP_PAYMENTS.md` |
| その他 | `.nojekyll` | `tools/setup_stripe_test.sh` |
| 今回追加 | ― | `tests/`、`package.json`、`.github/workflows/test.yml`、`docs/xr-phase1/` |

## 3. 外部ライブラリ

| ライブラリ | 旧版 | 最新版 | ライセンス |
| --- | --- | --- | --- |
| three.js r128（cdnjs） | ✅ | ✅ | MIT |
| supabase-js 2.50.0（jsdelivr） | ― | ✅ | MIT |
| stripe-node 17.7.0（Edge Function, npm） | ― | ✅ | MIT |
| supabase-js 2.45.4（Edge Function, npm） | ― | ✅ | MIT |
| Google Fonts（Dela Gothic One / Zen Kaku Gothic New / JetBrains Mono） | ✅ | ✅ | SIL OFL 1.1 |
| FluidR3 GM SoundFont（gleitz/midi-js-soundfonts 経由） | ― | ✅ | CC BY 3.0（README と `sounds/CREDITS.txt` にクレジット記載済み） |

- 【事実】両リポジトリとも `LICENSE` ファイルが無い（公開リポジトリだが、著作権上は全権利留保の扱い）。→ 経営判断事項（[SECURITY_AUDIT](SECURITY_AUDIT.md) §5）。
- 【事実】CDN スクリプトに SRI（`integrity` 属性）が無い。

## 4. 旧版→最新版で変わった点（コード差分）

| 領域 | 変化 |
| --- | --- |
| 多言語 | 6言語 → 12言語（हिन्दी・العربية(RTL)・Français・বাংলা・Русский・Bahasa Indonesia を追加）。初期言語の既定値 `en` → `ja` |
| セーブ | `save()` が `saveLocal()` ＋ `cloudPushSoon()`（クラウド保存）に分離。`settings` に `bgm`・`sfx` を追加 |
| 音響 | 新規：Web Audio 合成の効果音、オリジナル BGM 11曲、録音楽器サンプル＋ホールリバーブ（Ver.2.9〜2.11） |
| クラウド | 新規：Supabase ログイン（Google／メール）、クラウドセーブ、Stripe 決済（現在 `CLOUD.payments:false` で停止） |
| 課金 | 旧版は `payEnabled()` が開発版のみ（テスト購入）。最新版はサーバー側で価格・上限を判定する本番構成（停止中） |
| 演出 | 勝利画面のアニメーション、最後の1枚の自動公開 |
| PWA | アイコン一式とインストール対応を刷新 |
| 開発者機能 | 旧版は `dev.html` で開発者モードを使えた。最新版は `BUILD='release'` 固定かつ `dev.html` が無いため、`devOn()` が常に false（開発者画面のコードは残っているが到達できない） |

## 5. 旧版にしか無い、保全・再利用すべき資産

| 資産 | 価値 | 扱い |
| --- | --- | --- |
| `dev.html` ＋ `tools/build_release.py` | 開発者モード（全カード所持、確率変更、手札指定、CPU デッキ切替）を使える開発版を生成する仕組み。XR 実機検証で「特定のカードを手札に固定して召喚演出を確認」などに必須 | 再利用候補。最新版へ移植する場合は「単一 index.html から `BUILD` だけ書き換えて dev.html を生成する」逆方向の仕組みにするのが安全（ロードマップ P1-2） |
| `CHANGELOG.md`（Ver.2.4〜2.7 の詳細な仕様変更履歴） | 経済設計・ルール変更の根拠記録 | 旧リポジトリで保全（タグ `asset/taiwan-v2.7.0`）。最新版の CHANGELOG 作成時に参照 |
| `legacy/project-gate-2d.html` | 3D 化以前の 2D 版。低スペック端末向けの軽量 UI の参考 | 旧リポジトリで保全 |
| GitHub Pages 公開 URL（`oga-0923.github.io/Project_gate/`） | 旧版のプレイ環境 | 変更しない |

## 6. 統合方針（今回実施したこと）

- 最新版を正本とし、旧版のファイルを最新版へ上書き・コピーしていない（XR コードは同一のため移植対象なし）。
- 旧版リポジトリには **注釈付きタグ `asset/taiwan-v2.7.0` を追加しただけ**（ブランチ・ファイルは無変更）。
- 最新版には統合用ブランチ `integration/xr-multiplayer-phase1` を作成し、main には触れていない。ロールバック基準点として `baseline/v2.11.0` タグを main の `b8ad314` に付与。
