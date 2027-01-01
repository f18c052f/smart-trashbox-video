# Smart Trashbox 動画制作のツール選定と環境手順

> [Claude のドキュメント](https://claude.ai/artifact/7EhXk83s5mwoUpysjecixB)（2026-12-28 作成）を 2026-12-31 に写したもの。2027-01-01 に、内容を変えずに文章を読みやすく直した。
> 2つ目のタブは [導入の絵コンテと撮影準備](intro-storyboard.md)。

> **このリポジトリで使うときの注意**（写したときに追記。以下の本文は、内容は原本のまま）
>
> - 環境手順の2と3は、リポジトリを新しく作ったときの記録である。clone したあとは要らない。
> - 手順5も要らない。印刷部品の STL は、公開している smart-trashbox-tribute の `hardware/cad/stl/` から写し、`assets/cad/` に入れてある。
> - 手順6の「作ってください」の依頼文は、そのまま貼らない。omni の横と縦の動画はもうあるので、貼ると作り直しになる。
> - 動画ファイルは、動画ごとのフォルダに分けた。本文の `compositions/<題材>.html` は `compositions/<題材>/<題材>.html`、`renders/<題材>.mp4` は `renders/<題材>/<題材>.mp4` と読み替える（[compositions/README.md](../compositions/README.md)）。
> - バージョンが固定されているのは `package.json` の `npm run` だけである。`npx hyperframes` は、`npx hyperframes@0.10.79` と書くと同じバージョンで動く。
> - 解説動画の決まりは、下の依頼文より [SKILL.md](../.claude/skills/trashbox-explainer/SKILL.md) のほうが新しい。末尾の「決めること」にある強調色も、#E4572E に決まっている。

解説動画も Making も無料の HyperFrames と Claude Code で作る。AI に下書きを作らせ、カットの選び方と間は自分で決める。DaVinci Resolve は仕上がりに不満が残ったときだけ使う。

## 全体の流れ

解説動画も Making も HyperFrames 1つで作る。図の太枠は主に使うツール、点線は必要なときだけ使うツールを示す。

```mermaid
flowchart LR
  repo["リポジトリ<br>CADの形、実測値<br>計算式、シミュレーション"]
  footage["実写と録画<br>カメラ、OBS、Depth記録<br>BGMと作業音<br><b>ログは先にRec.709へ変換</b>"]
  hf["<b>HyperFrames</b><br>共通の色、文字、3D部品<br>Claude Codeが下書き<br>自分がカットと間を直す"]
  explainer["① 解説動画<br>技術ごとに1本<br>横と縦のmp4で書き出す"]
  making["② Making動画<br>実写が主役<br>解説は短く差し込む"]
  resolve["DaVinci Resolve<br>必要なときだけ仕上げ"]
  repo --> hf
  footage --> hf
  hf --> explainer
  hf --> making
  making -.-> resolve
  style hf stroke-width:3px
  style resolve stroke-dasharray:5 4
```

1つのツールで作るので、解説動画の部品と色をそのまま Making で使い回せる。

## 使うツールとスキル

| 役割 | 採用 | 選んだ理由 |
|---|---|---|
| 解説動画と Making | [HyperFrames](https://github.com/heygen-com/hyperframes) | Apache 2.0 で無料。3D、実写、音楽、色補正を1つで扱え、手で直せるタイムラインもある |
| 指示する AI | Claude Code | すでに使っている。HyperFrames の公式スキルがそのまま入る |
| 3D 素材 | build123d（trial の `cad/`） | 実物と同じ寸法の STL がそのまま使える |
| 画面の録画 | OBS Studio | KiCad、CAD、ビューアの操作を同じ解像度で撮れる |
| BGM | YouTube オーディオライブラリ | YouTube に上げる前提で使える曲を選べる |
| 仕上げ（必要なときだけ） | DaVinci Resolve 無料版 | 使い慣れている。書き出した動画の色と音を細かく直せる |

どれも追加費用は無い。Claude Code に入れるスキルは5つに絞る。

- HyperFrames 公式の3つ（`hyperframes`、`hyperframes-cli`、`media-use`）: 書き方、コマンド、実写と音の扱いを教える。
- 自作スキル `trashbox-explainer`: このシリーズの見た目と構成の決まりを教える。中身には「統一感とAIっぽさ対策」の節の決まりを使う。
- 自作スキル `trashbox-footage`: 実写の取り込みを受け持つ。ログ素材の変換と、カットどうしの色合わせに使う。

次のものは見送る。

- Remotion: 解説動画には十分使える。ただし Making まで1つでまかなうなら、拍の検出や実写の色補正が付いている HyperFrames のほうが合う。
- ChatCut: 実写の編集に強く、[無料版でも透かし無しの1080pで書き出せる](https://chatcut.io/docs/product-facts)。ただし編集機能は話し声の整理が中心で、4K と透過の書き出しは有料。HyperFrames での実写編集が合わなかったときの次の候補にする。
- video-use: 実写編集で人気のスキルだが、文字起こしを頼りにカットする作りで、外部サービス（ElevenLabs）のキーも要る。ナレーションの無い Making には合わない。
- Resolve の MCP 連携: [有料の Studio 版だけの機能](https://chatcut.io/blog/davinci-resolve-mcp)。
- 動画生成 AI、AI 音声: 実物と違う形や動きが混ざる。避けたい「AI で作った感」も出やすい。

HyperFrames は2026年に公開された新しいツールで、更新が速い。バージョンはプロジェクトごとに固定されるので、1本を作り終えるまでは上げない。

## 環境手順（Windows）

動画用に `smart-trashbox-video` という別リポジトリを作る。こうしておけば、2つのリポジトリがどちらに統合されても影響を受けず、重い素材も混ざらない。

手順2〜5は Linux で動作を確認した（HyperFrames 0.10.79、Node 22、2026年12月28日）。Windows の実機でも、縦動画の書き出しまでできた。

### 1. ソフトを入れる

```powershell
winget install OpenJS.NodeJS.LTS
winget install Gyan.FFmpeg
winget install OBSProject.OBSStudio
```

PowerShell を開き直し、`node -v` が 22.19 以上であることを確かめる。

### 2. プロジェクトを作る

```powershell
cd C:\Users\user\repos
npx hyperframes init smart-trashbox-video --non-interactive --skip-skills
cd smart-trashbox-video
git init
npx hyperframes telemetry disable
```

最後の行は利用状況の送信を止める設定である。

### 3. 公式スキルを入れる

```powershell
npx skills add heygen-com/hyperframes --skill hyperframes --skill hyperframes-cli --skill media-use --agent claude-code --yes
```

`.claude/skills/` に3つのスキルが入る。このフォルダもコミットする。`.gitignore` には次の5行を書く。LUT と BGM は配布元の規約があるので、リポジトリに含めない。

```text
renders/
.hyperframes/
assets/footage/
assets/luts/
assets/bgm/
```

### 4. 動作を確かめる

```powershell
npx hyperframes doctor
npx hyperframes render -o renders/test.mp4
npx hyperframes preview
```

`doctor` で必須の項目がすべて通り、「Title」と出る10秒の動画ができれば成功。`preview` はブラウザで編集画面を開く。アカウントの登録は要らない。

### 5. CAD の部品を持ち込む

```powershell
cd C:\Users\user\repos\smart-trashbox-trial\trials\03-mobile-base\cad
uv run python center_plate.py
uv run python bin_plate.py
mkdir C:\Users\user\repos\smart-trashbox-video\assets\cad
copy stl\*.stl C:\Users\user\repos\smart-trashbox-video\assets\cad\
git restore fig
```

スクリプトは `fig/` の図も書き直すため、最後の `git restore fig` で差分を戻す。CAD にあるのは中央板、柱、ゴミ箱の板だけで、モータ、オムニホイール、ゴミ箱は採寸値から簡単な形を作る。

終わったら動画のフォルダに戻り、STL が入ったことを確かめる。以降の `npx hyperframes` は必ずこのフォルダで実行する。

```powershell
cd C:\Users\user\repos\smart-trashbox-video
dir assets\cad
```

### 6. 作って書き出す

| 置き場所 | 中身 |
|---|---|
| `lib/` | 全動画で共有する色、文字、3D の部品 |
| `compositions/<題材>.html` | 横1920×1080の動画 |
| `compositions/<題材>-tall.html` | 縦1080×1920の動画。部品は横と同じものを読み込む |
| `assets/footage/` | 実写の素材（Git に入れない） |

`compositions/` の動画ファイルはまだ無い。先に Claude Code に作らせる。最初は CAD の部品が映るかを確かめるだけの短いものでよい。

```text
/hyperframes を使って、compositions/omni.html を作ってください。
- 1920×1080、30fps、4秒
- assets/cad/center-plate.stl を Three.js で読み込み、明るい無彩色の背景に斜め上から映す
- 部品をゆっくり右へ動かす。文字、音、飾りは入れない
- Three.js などのライブラリと共通の部品は lib/ に置き、縦動画からも使えるようにする
- 書き出す前に静止画を1枚見せる
```

`compositions/omni.html` ができたら、横の動画を書き出す。

```powershell
npx hyperframes render -c compositions/omni.html -o renders/omni.mp4
```

縦の動画は別のファイルになる。横の出来を確かめてから、Claude Code に作らせる。

```text
/hyperframes を使って、compositions/omni.html の縦版を compositions/omni-tall.html として作ってください。
- 1080×1920。長さと fps は横と同じ
- 部品、色、動きは lib/ の共通のものを使い、複製しない
- 変えるのはカメラの引きと移動距離だけ。部品が画面からはみ出さないようにする
- 書き出す前に静止画を1枚見せる
```

`compositions/omni-tall.html` ができたら書き出す。

```powershell
npx hyperframes render -c compositions/omni-tall.html -o renders/omni-tall.mp4
```

Making の素材にするときは、字幕なしで書き出す。`no-caption.json` の中身は `{"caption": false}` である。

```powershell
npx hyperframes render -c compositions/<題材>.html --variables-file no-caption.json -o renders/<題材>-nocaption.mp4
```

縦では横への移動がはみ出しやすいので、移動距離を短くする。文字は、ショートの操作ボタンや説明文が重なる下端と右端を避けて置く。

Resolve で実写に重ねたいときは、`--format mov` を付けて、背景が透明な動画（ProRes 4444）を書き出す。

## 統一感とAIっぽさ対策

「きれいに」「シンプルに」と頼むだけでは、Claude の手癖が出る。やることと禁止することを具体的に書き、自作スキルに入れる。

### 全動画で固定すること

| 項目 | 決まり（案） |
|---|---|
| 長さ | 10〜15秒 |
| 画角 | 横1920×1080を基本にし、縦1080×1920は必要なときだけ作る。縦でも部品、文言、動きは共通で、カメラの引きと文字の位置だけを変える |
| 構成 | 仕組みだけを見せる。実写は必須にせず、Making で使う |
| 主役 | 題材ごとに変える。機体、Depth 画像、軌道、グラフ、配線図など、その技術が一番伝わるものを選ぶ |
| 伝えること | 1本につき1文。冒頭で決め、入らない話は別の動画にする |
| 色 | 無彩色を基本に、強調色を1色だけ。強調色は注目点にしか使わない |
| 文字 | IBM Plex Sans JP の Medium（500）だけ。1画面に1文、20字以内 |
| 字幕 | 日本語56px、英語30pxの2段を左下に置く。解説動画は黒文字にする。実写は白文字に影を付け、画面の下だけうっすら暗くする。字幕の有無は書き出すときに選び、単体で投稿する動画には付け、Making の素材には付けない。図の中の説明の文字は、字幕の有無に関係なく残す |
| 3D | 機体や部品を3Dで映す動画だけの決まり。カメラは正面側の斜め上に置く。板は輪郭線、モータは薄い灰色、影は輪だけにする |
| 動き | 説明に必要な動きだけにする。動く主役は1画面に1つ。実物を映すときは、向きと速さを実物に合わせる |
| 数値 | 実測値か計算値だけを使い、仮の値には「想定」と付ける |

IBM Plex は「自動ひきこもり機」のタイトルにある等幅文字の雰囲気に合わせた案である。

### 使わない表現

- 紫や青のグラデーション、光る線、粒子、すりガラス風の板
- 角丸カードの横並び、絵文字、飾りのアイコン
- 要素が次々に下から浮き上がる登場、弾む動き、1文字ずつ出る文字
- 「〜とは？」「まとめ」の画面、見出しと箇条書きの画面
- 「革新的」「驚きの」などのあおり文句、AI 音声の読み上げ
- HyperFrames の既製テンプレートと既製ブロック（ほかの動画と同じ見た目になる）

### 人が決めるところ

1. 伝える1文と、映すものの順番を自分で決め、2〜3場面のメモにする。
2. Claude Code にはそのメモを渡し、先に静止画を3枚だけ出させる。
3. 静止画を見て「消せる要素」を1つ以上消してから、動きを付ける。

AI っぽさが最も出るのは、構成を丸ごと任せたときである。何を見せて何を見せないかは人が決める。

### 自作スキルを作る・直す依頼文

`smart-trashbox-video` で起動した Claude Code に、次の依頼文をそのまま貼る。上の決まりを変えたときは、この依頼文も直す。

```text
.claude/skills/trashbox-explainer/SKILL.md を、下の「正しい内容」に合わせて直してください（無ければ新しく作ってください）。

進め方:
1. 今の SKILL.md を読み、「正しい内容」と比べる
2. 今の SKILL.md にだけある決まりは、勝手に消さずに一覧で見せて、残すか聞く
3. lib/ の字幕の実際の値（大きさ、位置、色、影）が「正しい内容」と違うときは、直さずに違いを伝える
4. 確認が済んだら SKILL.md だけを直し、変えた点を短くまとめる
動画、静止画、lib/、compositions/ は変えないでください。

正しい内容:
---
name: trashbox-explainer
description: Smart Trashbox の要素技術を短く解説する動画を作る、直す、確認するときに必ず使う。Making 動画に字幕を付けるときにも使う。見た目と構成の決まり。
---

# 解説動画に共通
- 長さ: 10〜15秒。仕組みだけを見せる。実写は入れない
- 1文: 1本で伝える内容を1文に絞る。字幕もその1文だけにする
- 数値: 実測値か計算値だけを使い、仮の値には「想定」と付ける
- 説明の文字: 線や図形に添える文字は、必要なときだけ、対象のすぐ近くに日本語だけで置く
- 書体: IBM Plex Sans JP の Medium（500）だけ。日本語も英数字も同じ書体にする。フォントのファイルはプロジェクト内に置く
- 色: 明るい無彩色を基本にし、強調色はオレンジ #E4572E の1色だけ。強調色は注目点にだけ使う
- 動き: 説明に必要な動きだけ。動く主役は1画面に1つ
- 画角: 横1920×1080、30fps。縦1080×1920は、頼まれたときだけ同じ部品から作る
- 音: 付けない
- 色、書体、字幕などの共通の設定は lib/ に置き、各動画に書き写さない

# 字幕（解説動画と Making で共通）
- 形: 日本語と英語の2段。左揃えで左120px、英語の下端は画面の下から約88px
- 大きさ: 日本語56px、英語30px
- 長さ: 日本語は20字以内。英語は1行、45字以内
- 解説動画の色: 日本語は濃い文字色、英語は #6B6B6B。影は付けない
- 実写の色: 白。影は text-shadow: 0 0 3px rgba(0,0,0,.45), 0 2px 12px rgba(0,0,0,.45)。画面の下420pxを linear-gradient(to top, rgba(0,0,0,.5), rgba(0,0,0,.32) 45%, rgba(0,0,0,0)) で暗くする
- 帯や枠は付けない
- 有無: lib/ の共通部品を使い、caption で切り替える。単体で投稿する動画は字幕あり、Making の素材は字幕なし（--variables-file no-caption.json）で書き出す。図の中の説明の文字は、字幕なしでも残す
- 縦: ショートの操作ボタンや説明文と重なる下端と右端を避ける。大きさと位置は、作るときに静止画で確認する

# 主役の選び方
- 題材ごとに変える。機体、Depth画像、軌道、グラフ、配線図などから、その技術が一番伝わるものを選ぶ
- 機体を映すことを前提にしない

# 機体や部品を3Dで映す動画だけ
- カメラの角度、光、部品の見せ方は lib/ の共通設定を使う
- 動きの向きと速さの比は、実物に合わせる

# 使わない表現
- グラデーション（実写の字幕の下を暗くする処理だけは例外）、光る線、粒子、すりガラス風の板、角丸カード、絵文字、飾りのアイコン
- 下から浮き上がる登場、弾む動き、1文字ずつ出る文字
- 「〜とは？」「まとめ」の画面、箇条書きの画面、あおり文句、AI音声
- HyperFrames の既製テンプレートと既製ブロック

# 進め方
1. 伝える1文と、映すものの順番（2〜3場面）を確認する。決まっていなければ聞く
2. 依頼の数値と元データが違うときは、作る前に違いを伝えて確認を待つ
3. 動画を書き出す前に静止画を3枚見せ、確認を待つ
4. 確認が取れたら書き出す
```

## 解説動画の題材

最初の1本はオムニホイールがよい。素材がそろっていて、3D の見た目の決まりもここで作れる。

| 題材 | 伝える1文（案） | 元になるファイル | 素材 |
|---|---|---|---|
| オムニホイール | 真横に走るとき、奥の輪だけ2倍で回る | tribute `kinematics.cpp`、trial `cad/params.py` | そろっている |
| 時間との勝負 | 缶が落ちるまでに、動けるのは約0.64秒 | trial `05-simulation/sim.mjs` | そろっている（遅れ0.24秒は想定） |
| 許せるずれ | どの向きの缶でも入るのは ±38mm まで | trial `02-trash-bin/notes.md` | そろっている |
| 3Dプリントの足回り | 170mm の板2枚で、走る機構とゴミ箱を支える | trial `03-mobile-base/cad/` | そろっている |
| 手組みの基板 | 配線の間違いを、半田付けの前に見つける | trial `perfboard/layout.mjs` | そろっている |
| 落下地点の予測 | 飛んでいる途中の数点から、落ちる場所を出す | tribute `prediction_core/`、`trajectory_sim/` | シミュレーションのみ |
| 画像処理 | 学習済みモデルを使わず、距離の差だけで缶を見つける | tribute `flying_object_tracking/` | 実際の Depth 記録が必要 |

画像処理と予測は、trial の「04 固定側」で缶を投げた記録が取れてから作るとよい。

数値は trial の実測を優先する。tribute の設定には古い想定が残っている。たとえば加速度は、tribute の設定では 2.0m/s²、trial の実測では 4.2m/s² である。

## Making動画

目標は、「スマートLED本棚」の情報量を「自動ひきこもり機」の画づくりで見せること。これは2本を数秒おきの静止画で見比べた結果であり、音は確認していない。

冒頭のオマージュ部分は[導入の絵コンテと撮影準備](intro-storyboard.md)にまとめた。

| 作品 | 残したい点 | 直したい点 |
|---|---|---|
| [自動ひきこもり機](https://www.youtube.com/watch?v=9Ornaa_iXtA)（29秒） | 浅いピントと落ち着いた色がそろっている。文字はタイトルだけで伝わる | 仕組みや作る過程は出てこない |
| [スマートLED本棚](https://www.youtube.com/watch?v=91B_c6ebyrg)（5分32秒） | 構想から完成まで、工程がひと通りある | 下の3点 |

1. 説明部分（36〜107秒ごろ）: 白い図と黒い編集画面が交互に出て、文字も小さい。ここを解説動画の部品に置き換える。
2. 色と明るさ: 場面ごとの差が大きい。撮影時に露出とホワイトバランスを固定し、編集でもそろえる。
3. 完成シーン（307秒ごろ〜）: 縦動画なので左右が黒く、一番の見せ場が小さい。完成カットは必ず横で撮る。

### 今から撮っておく素材

撮り直せないものを優先する。

- [ ] 初めて投げる、初めて走る、初めて受け止める場面（失敗も残す）
- [ ] 缶を投げるスローモーション（120fps 以上）
- [ ] 投げたときの Depth 記録（Git に入らないので、別の場所に保管する）
- [ ] 半田付け、3Dプリント、組み立ての手元（三脚で固定）
- [ ] 各部品の単体カット（無地の背景、同じ光）
- [ ] モータ音、プリンタ音、缶が入る音

走行の計測中は ESP32 の青い LED が点く。これを画面に入れておくと、映像と走行記録の時刻を合わせられる。

### AI に下書きを作らせる手順

1. 素材を `assets/footage/raw/` に、カメラと設定ごとに分けて置く。使う秒数を自分で調べる必要はない。
2. `/trashbox-footage` で、素材のどの範囲を使うかの候補を Claude Code に選ばせる。候補をつないだ確認用の動画を1回見て、直したい番号だけ伝える。決まった範囲は `shots.md` に記録され、その部分だけが変換される。
3. BGM を `assets/bgm/` に置き、`npx hyperframes beats assets/bgm/<曲名>.mp3` で拍を調べる。静かな曲では拍の検出があてにならないので、曲の区切りの秒数を自分で書く。
4. Claude Code に、各素材の静止画とメモを照らし合わせて、カットの順番と秒数の表を出させる。
5. 表を直してから、下書きを作らせる。解説の部品は言葉が要るところに5〜10秒だけ入れる。
6. `npx hyperframes preview` で開き、自分の手でカットを移動し、長さを調整し、分割する。
7. 場面ごとの明るさと色を、HyperFrames の色補正でそろえる。作業音を足して書き出す。

素材を切る作業は2回に分ける。1回目は変換の前に、Claude Code が選んだ範囲を、前後に2秒の余裕を付けて切り出す。2回目はカットを並べたあとに、曲に合わせて細かい長さを決める。画面の切り抜きや拡大は色合わせの前に HyperFrames で行う。

テスト用の映像3本、音楽、3D の部品を1本につなげられることは確認した。実際に撮った素材での出来はまだ分からない。

AI の下書きには期待しすぎないこと。ある[比較の記録](https://moderncreator.app/2026-10-26-ali-abdaal-i-tried-learning-ai-video-editing-in-one-day)では、話し声のある素材の下書きは10点中7点だった。声の無い素材の下書きは「少しぎこちない」という評価で、完成までに約20回のやり直しがあった。見せ場のカット、間、音は自分で決める。

### ログ素材の色を整える手順

ログ素材はそのまま HyperFrames に入れない。HyperFrames の色補正が通常の色（Rec.709）を前提にしているためである。先に FFmpeg で変換し、そのあと HyperFrames で場面ごとの色をそろえる。

| カメラ | 変換に使う LUT | 注意 |
|---|---|---|
| Osmo Pocket 3（D-Log M） | [DJI 公式の D-Log M to Rec.709](https://www.dji.com/jp/lut) | 10bit なので、色を動かす余裕がある |
| α7III（S-Log3） | Sony 公式の S-Log3/S-Gamut3.Cine 用（PP8 で撮る） | 8bit なので、壁や空に縞が出やすい |

1. LUT を `assets/luts/` に置く。
2. 素材を `assets/footage/raw/` の `pocket3-dlogm`、`a7iii-slog3`、`normal`（ログでない素材）に分けて置く。
3. 初回だけ、下の依頼文でスキル `trashbox-footage` を作る。
4. カメラごとに1本ずつ変換させ、静止画で明るさと色を確かめる。合っていれば、残りもまとめて変換させる。
5. カットを並べたあと、基準のカットに合わせて色をそろえさせる。

```text
.claude/skills/trashbox-footage/SKILL.md を、次の内容で作ってください。素材の変換はまだしないでください。

---
name: trashbox-footage
description: Smart Trashbox の Making 動画で、カメラの素材を取り込む、使う範囲を選ぶ、ログ素材を通常の色に変換する、カットどうしの色と明るさをそろえるときに必ず使う。解説動画には使わない。
---

# 置き場所
- 元の素材: assets/footage/raw/ の下。フォルダ名でカメラと設定を見分ける。元の素材は変えない
- 変換した素材: assets/footage/ に、元と同じ名前の mp4 で出す。一部だけ切り出したものは、名前の後ろに開始秒を付ける（例: DJI_0001_12s.mp4）。動画の編集にはこちらだけを使う
- LUT: assets/luts/

# カメラごとの設定
| フォルダ | 素材 | LUT | 状態 |
|---|---|---|---|
| pocket3-dlogm | Osmo Pocket 3、D-Log M、10bit | DJI 公式の D-Log M to Rec.709 | 未確認 |
| a7iii-slog3 | α7III、S-Log3 / S-Gamut3.Cine、8bit | Sony 公式の S-Log3 / S-Gamut3.Cine 用（Rec.709 に変換するもの） | 未確認 |
| normal | ログでない素材 | 当てない | 確認不要 |

# 素材選び（変換の前に行う）
使う秒数を人に調べさせない。次の順で候補を出す。
1. 素材ごとに、時刻を焼き込んだ静止画の一覧を1枚作る。1コマの間隔は、20コマほどに収まるように決める。ログ素材は LUT を当てて見やすくする
2. 動きの大きさと音の大きさを測り、動きが始まる時刻、終わる時刻、大きな音が鳴る時刻を拾う
3. 一覧と測定の結果から、使えそうな範囲を選ぶ。投げる、走る、受け止めるなどの速い動きは、その前後だけ細かい間隔の静止画で確かめる
4. shots.md に、番号、ファイル名、何の場面か、開始、終了、選んだ理由を書く。ぶれ、ピンぼけ、何が映っているか分からないものは、使わない候補として分ける
5. 使う候補を番号順につないだ、番号入りの軽い確認用の動画を1本作り、renders/ に出す
6. 「3は不要」「5はもう少し前から」のような返事をもらい、shots.md を直す
- 時刻は、コマを間引く前に焼き込む。間引いたあとに焼き込むと、時刻が最大で1コマ分ずれる
- 何の場面か分からないときは、推測で書かずに聞く

# 変換
1. ffprobe で、ビット数、色の範囲（full / limited）、fps、長さを調べて表で見せる
2. 状態が「未確認」のカメラは、1本だけ変換し、前後の静止画を並べて見せて確認を待つ。確認が取れたら、この表の状態を「確認済み」に直し、LUT のファイル名も書く
3. 残りをまとめて変換する。shots.md で決まった範囲に、前後2秒ずつ余裕を付けて、そこだけを変換する（-i の前に -ss <開始> -t <長さ> を付ける）。範囲が決まっていない素材は変換しない。変換済みのものは飛ばす
- コマンド: ffmpeg -i <元> -vf "format=gbrp10le,lut3d=file=<LUT>:interp=tetrahedral,scale=out_color_matrix=bt709:out_range=tv,format=yuv420p" -c:v libx264 -crf 12 -color_primaries bt709 -color_trc bt709 -colorspace bt709 -c:a aac <出力>
- LUT のパスは、プロジェクトのフォルダからの相対パスで書く
- fps と解像度は変えない（スローモーションや、画面の一部の拡大に使うため）。画面の切り抜きもしない
- ログ素材を HyperFrames に直接入れない
- フォルダと中身が合わないように見えるとき、必要な LUT が無いときは、進めずに聞く

# 色合わせ
1. 基準のカットを聞く。決まっていなければ候補を2つ出す
2. ほかのカットを、HyperFrames の色補正（media-use スキル）で基準に近づける。直す順番は、明るさ、ホワイトバランス、コントラスト、彩度
3. 直す前と後の静止画を、基準のカットと並べて見せ、確認を待つ
- 自然な色を保つ。映画風などの色づけは、頼まれたときだけ
- 白飛びや縞が出たときは、隠さずに伝える

字幕の決まりは trashbox-explainer に従う。
```

模擬のログ映像で比べた結果、先に変換したほうが階調がよく残った（先に変換すると65段階、HyperFrames に直接入れると54段階、8bit の素材は31段階）。実際のカメラの素材ではまだ試していない。

### 最初に試す Making

今ある機体を10カットほど撮り、30秒の Making を作らせる。次の3つを見て、実写の編集を HyperFrames で続けるかを決める。

- 手で直したカットが半分以下で済んだか
- 色と明るさが、場面をまたいでそろったか
- Resolve で最初から作るより早かったか

2つ以上だめなら、実写の編集は ChatCut の無料版に替えるか、慣れた Resolve に戻す。解説動画はそのまま HyperFrames で作れる。

## 決めることと最初の一歩

決めることは次の2つ。

- [ ] 強調色を何色にするか。
- [ ] 最初に試す Making で、機体のどの場面を撮るか。

最初の一歩は次の順に進める。

1. 環境手順を済ませ、テストの動画を書き出す（12月28日に完了）。
2. オムニホイールの動画で、映すものの順番を決める（テスト用は決定済み）。
3. その1本を横と縦で作りながら、自作スキル `trashbox-explainer` に決まりを書き足す（テスト動画は横も縦も確認済み。本番の動画は未着手）。
4. 機体を10カット撮り、30秒の Making で AI の実写編集を試す。
5. 2本目の解説動画を、機体が主役でない題材で作り、並べて統一感を確かめる（「時間との勝負」でテスト済み）。

公開するときは、元作品「Smart Trashbox」（倉田稔氏）の tribute であることを概要欄に書く。
