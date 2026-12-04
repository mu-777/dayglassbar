---
name: explainer-video
description: DayGlassBar の説明動画（実画面録画・長尺/短尺×英/日・ナレーション付き。LP「使い方」の動画）を現在のバージョンで作り直す。「説明動画を作り直して」「紹介動画を新しい版で撮り直して」「LP の動画を更新して」等の依頼で使う。Windows 実機のローカルセッション専用（クラウドの Linux コンテナでは録画できない）。
---

# 説明動画を作り直す

手順・前提・落とし穴の正は **`tools/explainer-video/README.md`**。必ず最初に全文を読み、その順に進める。このファイルは進め方の要点だけを書く。

## 進め方

1. **環境を確かめる**: Windows であること、ディスプレイが 2560×1440・拡大率 200% であること（違えば座標の測り直しが要るとユーザーに伝える）、`ffmpeg`・`python`・`node_modules/electron`・StepCut プラグインがあること。
2. **ユーザーに PC から手を離してもらう時間を確保してから録画する**: `record.ps1` は本物のカーソルを動かす。1言語約5分。始める前に「これから約10分、PC に触らないでください」と伝え、了承を得てから実行する。触られたら、その場面だけ `-scenes` で録り直す。
3. **新しい版では、まず UI のずれを確かめる**（README 手順1）: `-scenes settings` だけ録り、`work/frames/*-chk-*.png` を Read で見る。クリック位置がずれていたら `config/layout-<lang>.json` を直す（物理ピクセル ÷ 2）。
4. 録画 → `mask.sh`（`SIM_*` の秒数は `sheet.sh` で確かめて直す）→ カード → `make_projects.py`。
5. **タイミングの見直し**（README 手順6）: StepCut の `frame`/`inspect` で、各ステップの区間・ズーム・注釈の位置が新しい録画に合っているかを見て、`make_projects.py` を直す。**JSON を直接直さない**（再生成で消える）。
6. `validate` → `export`（Azure の読み上げを使うので、書き出しの前にユーザーの了承を取る）。
7. 書き出した動画の要所を `frame` やフレーム抽出で見て確かめる。特に、塗りつぶし（時計・「[time simulation]」）が効いているか、個人のものが映っていないか。
8. LP を更新するなら `publish-web.sh`。commit・push はユーザーの指示を待つ。

## やらないこと

- 普段使いのブラウザ（一時プロファイル含む）を背景に使わない（README「落とし穴」）。
- 録画中に自動起動の登録やインストール版を手で触らない（`record.ps1` が前後で控えて戻す）。
- 書き出した動画・録画をリポジトリに入れない（`work/` は gitignore。LP の短尺2本だけは `web/public/assets/video/`）。

手順を変えたら `tools/explainer-video/README.md` とこのファイルの両方を直すこと。
