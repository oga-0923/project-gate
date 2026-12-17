# XR_AUDIT：WebXR・VR・AR・MR 実装監査

状態の表記：✅実装済み / 🟡部分実装 / ❌未実装 / 🔬実機検証が必要（[README](README.md) 参照）
対象：最新版 `index.html` 4340〜4459行「VR / MR（WebXR）」節、および 3D 節（3722行〜）。
旧版 `index.html` 3679〜3798行は **同一内容**（`diff` で差分ゼロを確認）。

## 1. 現状の XR 実装（コードで確認した事実）

| 項目 | 状態 | 実装内容 |
| --- | --- | --- |
| 対応判定 | ✅ | `navigator.xr.isSessionSupported('immersive-vr' / 'immersive-ar')` が true のときだけ「VRで遊ぶ」「MRで遊ぶ」ボタン（`#vrBtn` / `#mrBtn`）を表示 |
| セッション開始 | ✅🔬 | `requestSession(mode, {optionalFeatures:['local-floor','hand-tracking']})`、参照空間 `local-floor`、失敗時はヒント `w.xr` を表示 |
| 世界の縮尺 | ✅ | `XR.scale = 0.07`（卓の幅 約84cm）。`world` グループを縮小し、`SV.settings.tableHeight`（既定 0.78m）の高さ、前方 `0.6m` に置く |
| VR 表示 | ✅🔬 | 霧を切り、既存の 3D 卓をそのまま描画（`renderer.setAnimationLoop`） |
| MR 表示 | 🟡🔬 | `scene.background=null`、床・小物を非表示にしてパススルー越しに卓を表示。**机の面への位置合わせは無い**（hit-test・plane-detection・anchors 不使用） |
| コントローラー | ✅🔬 | `renderer.xr.getController(0/1)` に金色のレイを付け、`select` で `raycaster` → `battleAct()`（2D 画面と同じ操作関数）に渡す |
| 手の入力 | 🟡🔬 | `hand-tracking` は要求のみ。`renderer.xr.getHand()`・関節姿勢・手のモデル表示は無い |
| VR 内 HUD | ✅🔬 | キャンバス描画のスプライトでターン・ライフ・エネルギー・山札/手札・ヒントを表示。手札は卓手前に立体カードとして並ぶ。「ターン終了／もう一度」ボタンは立体の箱 |
| 終了処理 | ✅ | セッション `end` で縮尺・霧・背景を戻す。メニューに戻ると XR を終了 |
| 掴む操作（squeeze） | ❌ | 未使用 |
| 触覚フィードバック | ❌ | `gamepad.hapticActuators` 未使用 |
| 空間音響 | ❌ | 音声は全てステレオ（PannerNode 不使用） |
| DOM オーバーレイ / レイヤー | ❌ | `dom-overlay`・`layers` 不使用 |
| 未使用の設定値 | ― | `XR.tableHeight` は定義のみで、実際は `SV.settings.tableHeight` を使う（無害な重複） |

## 2. 実機検証が必要な項目（コードだけでは確定できない）

| # | 項目 | 想定端末 | 確認方法 |
| --- | --- | --- | --- |
| X1 | VR ボタンが出て、セッションが開始できる | Meta Quest 2/3/3S（Quest Browser）、PC VR（Chrome + SteamVR） | 公開 URL で練習対戦 →「VRで遊ぶ」 |
| X2 | MR でパススルーが表示され、卓が机の高さに合う | Quest 3/3S | 設定の卓の高さを変えて確認 |
| X3 | コントローラーのレイで手札→場→攻撃→ターン終了まで一通り遊べる | Quest | 1試合完走 |
| X4 | ハンドトラッキング時にピンチで選択できるか（【推測】Quest Browser はピンチを `select` として発火するので動く可能性が高い） | Quest | コントローラーを置いて操作 |
| X5 | フレームレート（目標 72fps 以上）。手札のテクスチャを HUD 更新ごとに作り直すため（`updateXRHud` が毎回 `cardTex` で新しいメッシュを生成）、カクつきの恐れ | Quest 2（最も非力） | Quest の性能オーバーレイ / OVR Metrics Tool |
| X6 | Apple Vision Pro の Safari（WebXR は immersive-vr のみ・hand 入力中心） | Vision Pro | 【推測】ボタンは出るがレイ表示が手に追従しない可能性 |
| X7 | Android Chrome の immersive-ar（スマホ AR） | ARCore 対応端末 | 【推測】MR ボタンが出るが、画面タップの `select` で操作できるか未確認 |
| X8 | three.js r128（2021年）の WebXR 実装が最新の Quest Browser で問題ないか | Quest | 【推測】r128 は WebXR 対応済みだが、手のモデル（`XRHandModelFactory`）等はアドオンの読み込みが必要 |

※ 今回のセッションでは XR 実機を使えないため、X1〜X8 はすべて未検証。

## 3. 再利用できるコード

| コード | 再利用先 |
| --- | --- |
| `startXR` / `enterXR` / `exitXR`（セッション管理・縮尺切替） | XR 入力・描画モジュールの土台としてそのまま流用可 |
| `onXRSelect` → `battleAct()` | 入力を「操作コマンド」に変換して共通ルールに渡す構造。オンライン化時は `battleAct` の代わりに「コマンド送信」へ差し替えればよい（[MULTIPLAYER_DESIGN](MULTIPLAYER_DESIGN.md) §4） |
| `updateXRHud` | 相手の状態表示を追加すれば対人戦の HUD に流用可。ただしテクスチャ再生成の最適化が必要 |
| `buildMonster` ＋ `summonFx` 群 | 等身大召喚・空間演出の素材。手続き生成なので追加アセット不要 |
| ペイント（`SV.paint`） | VR/MR の自分のモンスターにも反映済み。対戦相手の見た目同期に流用可 |

## 4. 目標体験までの技術課題

| 目標 | 必要な技術 | 難所 |
| --- | --- | --- |
| ハンドジェスチャーでカード操作 | `XRHand` 関節取得、ピンチ・掴み・離す判定、カードの物理的な掴み移動 | 誤操作対策（確定ジェスチャーの設計）、r128 から最新 three.js への更新 |
| 同じ机を共有する MR 対戦 | 卓の位置合わせ：①両者が机の同じ点をピンチして登録（最小構成）、②`anchors` ＋共有、③画像マーカー | WebXR には端末間でアンカーを共有する標準 API が無い（【事実】2026年時点で shared anchors は標準化されていない、と認識。【推測】①の手動合わせが最も確実） |
| モンスターの立体召喚 | 縮尺 0.07 の卓上から、召喚時だけ等身大に拡大する演出 | 描画負荷、相手との視点共有 |
| 空間音響 | 音源ごとに `PannerNode`（HRTF）を付け、モンスターの位置に追従 | Quest のオーディオ遅延（🔬） |
| 触覚 | `hapticActuators[0].pulse()`、外部デバイスは抽象化層を挟む | ブラウザごとの対応差（🔬） |
