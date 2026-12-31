# compositions

動画1本につき1フォルダ。その動画だけで使う物は、すべてこの中に置く。複数の動画で使う物は `lib/` に置く。

| 置き場所 | 内容 |
| --- | --- |
| `compositions/<動画名>/<動画名>.html` | 横1920×1080 |
| `compositions/<動画名>/<動画名>-tall.html` | 縦1080×1920。作るときだけ |
| `compositions/<動画名>/*-shot.js` | その動画のショット（時間と動き）。横と縦で共通 |
| `renders/<動画名>/` | 書き出した動画と静止画（Git に入れない） |

| 動画 | 内容 |
| --- | --- |
| `omni/` | 真横に走るときの車輪の回り方。時間と動きは `omni-shot.js` にあり、横と縦は `area`（機体を収める範囲）と `backTurns`（奥の輪が回る数。移動距離が決まる）だけを変える |
| `time/` | 真横から見た缶の軌道。`throw-shot.js` が、投げ方の値から計算して2Dの線（SVG）で描く。縦横は同じ縮尺。`area`（図を収める範囲）とラベルの位置は、コンポジションから渡す |
| `explode/` | ゴミ箱の分解。字幕なし。`explode-shot.js` が、層を上から順に離し、逆の順で戻す。この動画だけ、カメラを20度まで下げ、板を面で描く。離したゴミ箱の上側は、画面の外に出す |
| `test-caption/` | 実写の上での字幕の見え方を確かめるページ。動画には使わない |

書き出すときは、プロジェクトのフォルダで次を実行する。出力先に動画名のフォルダを付ける。

```powershell
npx hyperframes@0.10.79 render -c compositions/explode/explode.html -o renders/explode/explode.mp4
```

HTML の中のパスは、フォルダの深さに関係なく、プロジェクトのルート基準で書く（`lib/...`、`compositions/<動画名>/...`、`assets/...`）。

`snapshot` と `check` は、ここの HTML を直接渡すと `lib/` と `assets/` を読めない（静止画が真っ白になる）。プロジェクトを別のフォルダに写し、見たい HTML を `index.html` の名前で置いて、そのフォルダを渡す。`render -c` はそのまま使える。
