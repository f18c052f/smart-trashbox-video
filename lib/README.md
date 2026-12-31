# lib

横・縦どちらのコンポジションからも使う共通ファイル。

| ファイル | 内容 |
| --- | --- |
| `explainer.css` | 解説動画に共通の色、書体（IBM Plex Sans JP Medium）、図の中の数値のラベル（`label`）。3D の色もここから読む |
| `caption.css` | 字幕（画面下の `caption`。中に日本語 `caption-ja` と英語 `caption-en` の2段）の書体、大きさ、位置、色。解説動画は `caption-dark`、実写は `caption-light`（白い文字に影、画面の下420pxを暗くする）も付ける。縦は日本語だけで、`caption-dark` だけに対応 |
| `caption.js` | 変数 `caption` が false のとき、字幕（日本語、英語、暗くする処理）を全部消す。`label` は残る |
| `cad-look.js` | 3D の見せ方の共通設定。カメラの角度（正面側の斜め上）、光、影の濃さと、部品の描き方。主役は `solid`（影あり）、主役を隠す部品は `pale`（薄く、影なし）、大きな板は `outline`（輪郭線だけ）、目印は `mark`、強調色で丸ごと見せる部品は `accent`（影なし）で描く。見せ方はここだけで変える |
| `cad-stage.js` | 3D の舞台。`cad-look.js` のカメラ、光、影で機体を映す。動く範囲の全体が `area` に収まるように、カメラの距離を決める |
| `robot-dims.js` | 機体の寸法。`smart-trashbox-tribute/hardware/cad/params.py` の値の写し |
| `drive-base.js` | 3輪の機体の形。描き方は `cad-look.js` を使う。走った距離から各輪の回転を計算する |
| `omni-shot.js` | omni のショット。時間と動きはここにあり、横（`omni.html`）と縦（`omni-tall.html`）は `area`（機体を収める範囲）と `backTurns`（奥の輪が回る数。移動距離が決まる）だけを変える |
| `chassis.js` | ゴミ箱全体を、上下に離せる5つの層（車輪とモータ、中央板、基板と電池、ゴミ箱の板と柱、ゴミ箱）で組み立てる。印刷した部品は `assets/cad/` の STL（tribute の `hardware/cad/stl/` の写し）、買った物は寸法から作った簡単な形。電池の場所は図面が無く、持ち主に確かめた |
| `explode-shot.js` | explode（`explode.html`）のショット。層を上から順に離し、逆の順で戻す。この動画だけ、カメラを20度まで下げ、板を面で描く。離したゴミ箱の上側は、画面の外に出す |
| `throw-shot.js` | time（`time.html`）のショット。真横から見た缶の軌道を、投げ方の値から計算して2Dの線（SVG）で描く。縦横は同じ縮尺。`area`（図を収める範囲）とラベルの位置は、コンポジションから渡す |
| `three/three.bundle.min.js` | three 0.188.0（MIT）に `STLLoader` と `toCreasedNormals` を加え、esbuild で1ファイルにまとめた UMD 版。`window.THREE` で使う |
| `gsap/` | gsap 3.15.0 |

字幕のある動画では、`explainer.css` の次に `caption.css` を `<link>` で、`caption.js` を `<script>` で読む。`<html>` の `data-composition-variables` に `caption`（boolean、初期値 true）を書き、`applyCaption(ルート要素)` を1回呼ぶ。字幕なしは、`render` に `--variables-file no-caption.json` を付けて書き出す。

3D の動画では、`explainer.css` を `<link>` で読んだあと、`gsap.min.js`、`three.bundle.min.js`、`robot-dims.js`、`cad-look.js`、`drive-base.js`、`cad-stage.js`、`omni-shot.js` の順に `<script src="lib/...">` で読む。`explode` は `drive-base.js` の次に `chassis.js` を足し、最後を `explode-shot.js` にする。2D の `time` は `gsap.min.js` と `throw-shot.js` を読む。パスは `compositions/` の中からでもプロジェクトのルート基準で書く。

画面サイズと長さは、コンポジションのルート要素の `data-width`、`data-height`、`data-duration` から読む。

`snapshot` と `check` は、`compositions/` の HTML を直接渡すと `lib/` と `assets/` を読めない（静止画が真っ白になる）。プロジェクトを別のフォルダに写し、見たい HTML を `index.html` の名前で置いて、そのフォルダを渡す。`render -c` はそのまま使える。
