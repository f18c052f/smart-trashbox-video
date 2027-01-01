# lib

複数の動画で使う共通ファイル。1本の動画だけで使う物は `compositions/<動画名>/` に置く（[compositions/README.md](../compositions/README.md)）。

| ファイル | 内容 |
| --- | --- |
| `explainer.css` | 解説動画に共通の色、書体（IBM Plex Sans JP Medium）、図の中の数値のラベル（`label`）。3D の色もここから読む |
| `caption.css` | 字幕の書体、大きさ、位置、色。画面下の `caption` の中に、日本語 `caption-ja` と英語 `caption-en` の2段を置く。`caption` には、解説動画なら `caption-dark`、実写なら `caption-light`（白い文字に影を付け、画面の下420pxを暗くする）も付ける。縦の字幕は日本語だけで、`caption-dark` だけに対応している |
| `caption.js` | 変数 `caption` が false のとき、字幕（日本語、英語、暗くする処理）を全部消す。`label` は残る |
| `black.css` | Making の黒い画面。白い文を中央に1つ置く `black-line` |
| `cad-look.js` | 3D の見せ方の共通設定。カメラの角度（正面側の斜め上）、光、影の濃さ、部品の描き方を決める。主役は `solid`（影あり）、主役を隠す部品は `pale`（薄く、影なし）、大きな板は `outline`（輪郭線だけ）、目印は `mark`、強調色で丸ごと見せる部品は `accent`（影なし）で描く。進む向きや速さの矢印は `arrow`、床の薄い線は `floorLines` で描く。見せ方を変えるときは、このファイルだけを直す |
| `cad-stage.js` | 3D の舞台。`cad-look.js` のカメラ、光、影で機体を映す。動く範囲の全体が `area` に収まるように、カメラの距離を決める。`closeUp` を使うと、カメラを動かさずに一部へ寄れる |
| `motion.js` | 加速、等速、減速の動き（`glide`）と、それをつないだ道のり（`legs`）。機体や車輪を走らせる動画で使う |
| `robot-dims.js` | 機体の寸法。`smart-trashbox-tribute/hardware/cad/params.py` の値の写し |
| `drive-base.js` | 3輪の機体の形。描き方には `cad-look.js` を使う。走った距離から各輪の回転を計算する。`follow` を使うと、どの方向へも走れて、床に付いたローラーも回る。車輪1個だけを作る `buildOmniWheel` もある |
| `chassis.js` | ゴミ箱全体を、上下に離せる5つの層（車輪とモータ、中央板、基板と電池、ゴミ箱の板と柱、ゴミ箱）で組み立てる。印刷した部品には `assets/cad/` の STL（tribute の `hardware/cad/stl/` の写し）を使い、買った物は寸法から簡単な形を作る。電池の場所は図面が無く、持ち主に確かめた |
| `throw.js` | 缶を投げる動き。缶の軌道は、記録での中央値（高さ、速さ、時間）から計算する。腕の振りは想定 |
| `depth-room.js` | 部屋と人の深度画像を、実物と同じカメラの置き方で描く。背景との差が0.25m以上の画素を選ぶ計算も、画素ごとに行う。`find-blobs` と `find-falling` で使う |
| `three/three.bundle.min.js` | three 0.188.0（MIT）に `STLLoader` と `toCreasedNormals` を加え、esbuild で1ファイルにまとめた UMD 版。`window.THREE` で使う |
| `gsap/` | gsap 3.15.0 |

字幕のある動画では、`explainer.css` の次に `caption.css` を `<link>` で、`caption.js` を `<script>` で読む。`<html>` の `data-composition-variables` に `caption`（boolean、初期値 true）を書き、`applyCaption(ルート要素)` を1回呼ぶ。字幕なしで書き出すときは、`render` に `--variables-file no-caption.json` を付ける。

3D の動画では、まず `explainer.css` を `<link>` で読む。次に `gsap.min.js`、`three.bundle.min.js`、`robot-dims.js`、`cad-look.js`、`drive-base.js`、`cad-stage.js` をこの順に `<script src="lib/...">` で読み、最後にその動画のショットを読む。ゴミ箱全体を映すときは、`drive-base.js` の次に `chassis.js` を足す。2D の動画は `gsap.min.js` とショットだけを読む。

画面サイズと長さは、コンポジションのルート要素の `data-width`、`data-height`、`data-duration` から読む。
