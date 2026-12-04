# 説明動画（実画面録画）の作り方

LP の「使い方」節に載せている紹介動画と、長尺版（約2分15秒）を、**新しいバージョンの DayGlassBar で同じ内容のまま作り直す**ための手順とスクリプトです。

作るものは4本です。
- 長尺 2:15 × 英/日
- 短尺 1:00 × 英/日（LP 用）

どれもナレーションと焼き込み字幕付きで、`.srt` も出ます。
初版は 2026-12-04 に v0.3.1 で作りました。

## 全体の流れ

```
record.ps1 ──→ work/rec/*.mp4 ──mask.sh──→ work/clean/*.mp4 ─┐
cards/render.cjs ─────────────────────────→ work/img/*.png ───┼─ make_projects.py ─→ work/*.stepcut.json
                                                             │                        │ StepCut で書き出し
                                                             └────────────────────────┴→ work/dayglassbar-*.mp4
                                                                       publish-web.sh ─→ web/public/assets/video/
```

| ファイル | 役割 |
| --- | --- |
| `record.ps1` | 1言語分の場面を自動で録画する。カーソルを動かし、トレイメニューと設定窓を操作する。 |
| `lib.ps1` | 録画・カーソル操作・アプリ起動の部品。`record.ps1` が読み込む。 |
| `config/layout-<lang>.json` | クリック位置。**論理座標**（200% なら物理 ÷ 2）。UI が変わったらここを測り直す。 |
| `config/settings-<lang>.json` | 録画用の設定。月〜金 9:00〜18:00、昼休憩 12:00〜13:00、太さ 24px、展開時 80px。 |
| `bg/` | バーの後ろに置くダミーの「メモ」窓（Electron）。個人情報を画面に出さないため。 |
| `mask.sh` | タスクバーの時計（実時刻）とトレイメニューの「[time simulation]」を塗りつぶし、30fps に揃える。 |
| `sheet.sh` | 録画から静止画を6枚並べた一覧を作る。切り出し位置や塗りつぶしの時間を決めるのに使う。 |
| `cards/` | タイトル・エンドのカード画像（1920×1080）を Electron で描く。 |
| `make_projects.py` | StepCut のプロジェクト4本を生成する。**ナレーション・字幕・カット・ズームの正はここ**（JSON を直接直さない）。 |
| `publish-web.sh` | 短尺2本を LP に置く（faststart 化と poster の切り出し）。 |

作業フォルダは `tools/explainer-video/work/` です（gitignore 済み）。場所は環境変数 `DGB_VIDEO_WORK` で変えられます。録画・中間ファイル・書き出した動画はすべてここに入り、リポジトリには入りません。LP に置く短尺だけは `publish-web.sh` が `web/public/assets/video/` にコピーします。

## 前提

- **Windows 11、2560×1440 のディスプレイを拡大率 200% で使用**。座標・ズーム範囲・塗りつぶし位置はこの前提で決めてある。違う環境では `config/layout-*.json`、`mask.sh`、`make_projects.py` の座標を測り直す。
- **タスクバーは濃色**（塗りつぶしの色 `0x23292F` がこれに合わせてある）。
- **DayGlassBar のトレイアイコンは「^」（隠れているアイコン）の中の左上**にある。録画は「^」を押してからアイコンを押す。
- `ffmpeg` と `python` が PATH にある。
- リポジトリ直下で `npm install` を済ませてある（`node_modules/electron` を使う）。
- **StepCut** と、Claude Code の StepCut プラグイン（`stepcut:edit-project`）。
  - 読み上げは Azure（英 `en-US-JennyNeural`／日 `ja-JP-NanamiNeural`）。
  - Azure の鍵は StepCut アプリの設定にあり、リポジトリには置かない。
  - Azure を有効にしていない環境では OS 標準の声になる。

## 手順

### 1. UI が変わっていないか確かめる（新しい版で録るとき）

設定窓やトレイメニューの並びが変わっていると、クリック位置がずれます。
まず1場面だけ録り、確認用の静止画を見ます。

```powershell
powershell -ExecutionPolicy Bypass -File tools\explainer-video\record.ps1 -lang en -scenes settings
```

`work/frames/` の次の画像で、クリックした場所が狙いどおりかを見ます。
- `en-chk-traymenu.png`
- `en-chk-settings.png`
- `en-chk-appearance.png`

ずれていたら `config/layout-en.json` を直します。画像は物理ピクセルなので、**2 で割った値**を書きます。日本語も同じように確かめます（メニュー項目の幅が違うので、日本語は値が少し違います）。

| キー | 押す場所 |
| --- | --- |
| `overflow` | タスクバーの「^」 |
| `trayIcon` | 「^」の中の DayGlassBar アイコン |
| `menuSettings` | トレイメニューの「設定...」 |
| `menuHide` | トレイメニューの「翌日まで非表示」 |
| `monEndHour` | 月曜の終了時刻の「時」の欄（`17` を打ち込む） |
| `save` | 「保存して適用」 |
| `scrollToAppearance` | 「表示」セクションが見えるまでのホイール回数 |
| `edgeSelect` | 「辺」のプルダウン（↑↑ Enter で「右」→「下」） |

### 2. 録画する（1言語 約5分・その間 PC に触らない）

```powershell
powershell -ExecutionPolicy Bypass -File tools\explainer-video\record.ps1 -lang en
powershell -ExecutionPolicy Bypass -File tools\explainer-video\record.ps1 -lang ja
```

場面は `hook`・`timelapse`・`hover`・`settings`・`hide` の5つです。`-scenes hover,hide` のように、一部だけ録り直せます。

スクリプトは前後で次のことを自動で行います。
- **録画前**
  - インストール版の DayGlassBar を止める。
  - 自動起動の登録（`HKCU\...\Run` の `electron.app.DayGlassBar`）を控える。
  - ウィンドウを全部最小化する。
- **録画後（失敗しても実行する）**
  - 自動起動の登録を元に戻す。
  - インストール版を起動し直す。
  - 最小化したウィンドウを戻す。

途中で PC に触ると、その場面が台無しになります。その場面だけ `-scenes` で録り直してください。

### 3. 塗りつぶす

```bash
bash tools/explainer-video/mask.sh
```

`mask.sh` の先頭にある `SIM_*`（トレイメニューが開いている秒数）は録画ごとに少しずれます。`sheet.sh` で 6〜10 秒あたりを並べ、メニューが開いて閉じるまでの範囲になっているか確かめます。

```bash
bash tools/explainer-video/sheet.sh en-settings-menu en-settings "6.5 7 7.5 9 9.5 10"
```

### 4. タイトル・エンドのカードを作る

```powershell
node_modules\electron\dist\electron.exe tools\explainer-video\cards\render.cjs --out=tools\explainer-video\work\img
```

`bg/main.cjs` と `cards/render.cjs` の拡張子は `.cjs` のままにします。リポジトリの `package.json` が `"type": "module"` なので、`.js` にすると `require` が使えず、Electron がエラーダイアログを出して止まります。

`DGB_VIDEO_WORK` を変えたときは、`--out` をその下の `img` にします。

### 5. StepCut のプロジェクトを生成する

```bash
python tools/explainer-video/make_projects.py
```

### 6. タイミングの見直し

録画し直すと、操作のタイミングが少しずれることがあります。`make_projects.py` の次の値が新しい録画に合っているかを確かめます。
- 各ステップの `segments`（どこからどこまで使うか）
- ズームの時刻と範囲
- 「過ぎた時間／昼休憩／カレンダーの予定」の注釈の高さ（`labels()` の y）

確かめるには StepCut の CLI を使います。Claude Code に「StepCut のプロジェクトを確認して」と頼めば `stepcut:edit-project` スキルで進みます。
- `frame`: 指定した時刻の画を出す。
- `inspect`: 読み上げの実際の長さと、各ステップの時刻を出す。

ナレーションや字幕の文言も `make_projects.py` の `T` にあります。

### 7. 書き出す

StepCut の CLI の `validate` を通してから `export` します。StepCut の画面で開いて書き出しても同じです。

`work/dayglassbar-{long,short}-{en,ja}.mp4` と `.srt` ができます。

### 8. LP に載せる

```bash
bash tools/explainer-video/publish-web.sh
```

`web/public/assets/video/demo-<lang>.mp4` と `demo-<lang>-poster.jpg` を置き換えます。LP 側の仕組みは `web/README.md`「使い方の動画」にあります。

## 落とし穴（初版で実際に踏んだもの）

- **`DAYGLASSBAR_FAKE_NOW` の時は2桁で書く**（`08:57`）。`8:57` は黙って実時刻になり、朝5時台の画になった。
- **座標は2種類ある**: カーソルは論理座標（1280×720）、ffmpeg の録画は物理ピクセル（2560×1440）。
- **背景に普段使いのブラウザを使わない**: Edge を一時プロファイルで開くと Windows アカウントで自動サインインし、ブックマークや拡張機能が同期されて映った。そのため `bg/` のダミー窓にしてある。
- **インストール版と開発版は自動起動の登録を共有している**。開発版を起動すると登録が書き換わるので、`record.ps1` が前後で控えて戻している。
- **gdigrab は 2560×1440 で約19fps しか出ない**。`mask.sh` で 30fps に揃えている。マウスの動きが少しカクつくのはこのため。
- **ffmpeg の `drawtext` は Windows で fontconfig ごと落ちる**。`sheet.sh` に時刻の文字を入れていないのはこのため。
- **「隠れているアイコン」には他のアプリのアイコンも映る**。トレイ操作の場面では避けられない。
- **日本語の読み**: 「縁」は「えん」と読まれるので、StepCut の辞書で「ふち」に置き換えている（`make_projects.py` の `dictionary`）。字幕はそのまま。
