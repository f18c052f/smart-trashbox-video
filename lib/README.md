# lib

横・縦どちらのコンポジションからも使う共通ファイル。

| ファイル | 内容 |
| --- | --- |
| `explainer.css` | 解説動画に共通の色、書体（IBM Plex Sans JP Medium）、文字の位置。3D の色もここから読む |
| `cad-stage.js` | 3D の舞台。カメラの角度、光、影を決める。動く範囲の全体が `area` に収まるように、カメラの距離を決める |
| `robot-dims.js` | 機体の寸法。`smart-trashbox-trial/trials/03-mobile-base/cad/params.py` の値の写し |
| `drive-base.js` | 3輪の機体（中央板、モータ、ブラケット、オムニホイール）。走った距離から各輪の回転を計算する |
| `omni-shot.js` | omni のショット。時間と動きはここにあり、横（`omni.html`）と縦（`omni-tall.html`）は `area`（機体を収める範囲）だけを変える |
| `three/three.bundle.min.js` | three 0.188.0（MIT）に `STLLoader` と `toCreasedNormals` を加え、esbuild で1ファイルにまとめた UMD 版。`window.THREE` で使う |
| `gsap/` | gsap 3.15.0 |

`explainer.css` を `<link>` で読んだあと、`gsap.min.js`、`three.bundle.min.js`、`robot-dims.js`、`drive-base.js`、`cad-stage.js`、`omni-shot.js` の順に `<script src="lib/...">` で読む。パスは `compositions/` の中からでもプロジェクトのルート基準で書く。

画面サイズと長さは、コンポジションのルート要素の `data-width`、`data-height`、`data-duration` から読む。
