# lib

横・縦どちらのコンポジションからも使う共通ファイル。

| ファイル | 内容 |
| --- | --- |
| `explainer.css` | 解説動画に共通の色、書体（IBM Plex Sans JP Medium）、文字の位置（1文は `caption`、数値のラベルは `label`）。3D の色もここから読む |
| `cad-look.js` | 3D の見せ方の共通設定。カメラの角度（正面側の斜め上）、光、影の濃さと、部品の描き方。主役は `solid`（影あり）、主役を隠す部品は `pale`（薄く、影なし）、大きな板は `outline`（輪郭線だけ）、目印は `mark` で描く。見せ方はここだけで変える |
| `cad-stage.js` | 3D の舞台。`cad-look.js` のカメラ、光、影で機体を映す。動く範囲の全体が `area` に収まるように、カメラの距離を決める |
| `robot-dims.js` | 機体の寸法。`smart-trashbox-trial/trials/03-mobile-base/cad/params.py` の値の写し |
| `drive-base.js` | 3輪の機体の形。描き方は `cad-look.js` を使う。走った距離から各輪の回転を計算する |
| `omni-shot.js` | omni のショット。時間と動きはここにあり、横（`omni.html`）と縦（`omni-tall.html`）は `area`（機体を収める範囲）と `backTurns`（奥の輪が回る数。移動距離が決まる）だけを変える |
| `throw-shot.js` | time（`time.html`）のショット。真横から見た缶の軌道を、投げ方の値から計算して2Dの線（SVG）で描く。縦横は同じ縮尺。`area`（図を収める範囲）とラベルの位置は、コンポジションから渡す |
| `three/three.bundle.min.js` | three 0.188.0（MIT）に `STLLoader` と `toCreasedNormals` を加え、esbuild で1ファイルにまとめた UMD 版。`window.THREE` で使う |
| `gsap/` | gsap 3.15.0 |

3D の動画では、`explainer.css` を `<link>` で読んだあと、`gsap.min.js`、`three.bundle.min.js`、`robot-dims.js`、`cad-look.js`、`drive-base.js`、`cad-stage.js`、`omni-shot.js` の順に `<script src="lib/...">` で読む。2D の `time` は `gsap.min.js` と `throw-shot.js` だけを読む。パスは `compositions/` の中からでもプロジェクトのルート基準で書く。

画面サイズと長さは、コンポジションのルート要素の `data-width`、`data-height`、`data-duration` から読む。
