# ひみつのタイプ図鑑　再審査前の確認版

現行の Cloudflare Pages プロジェクト `shindan-park` を基にしたローカル作業版です。基準は本番デプロイ `c6543349` です。Git の `published` ブランチには、2026年12月4日に本番から取得した HTML、CSS、JS、SVG、robots.txt、ads.txt、サイトマップを保存しました。配信用スクリプトのひな型は、同サイトの12本版ソースから引き継ぎました。改修ブランチは `review/adsense-zukan` です。

## この版を開く

ZIP を展開して、この README と同じフォルダーで次を実行します。Node.js 22 以降を推奨します。追加パッケージのインストールは不要です。

```sh
node preview.mjs
```

ブラウザーで http://127.0.0.1:8080/ を開いてください。図鑑は http://127.0.0.1:8080/zukan/ です。終了は Ctrl+C です。本番と同じ形式の同梱 Worker をローカルで動かすので、存在しないパスの404や、末尾のスラッシュを補うリダイレクトも確認できます。HTML内のサイト識別情報と外部へ渡す共有URLは本番ドメインを使用します。結果画面の「図鑑で読む」リンクはローカルで開きます。

## 編集と検証

`data/<診断slug>.json` がタイプ・称号・ランチ候補の編集元です。図鑑と結果画面をそれぞれ編集する必要はありません。8問形式の12本は設問と選択肢もここにあります。9問・24問の設問と判定処理は各 `site/quiz/` のテンプレートに、8問形式の共通画面と処理は `templates/quiz.html` と `templates/quiz.js` にあります。`dist/` と `worker/` は生成物です。

Python 3.10 以降の標準ライブラリでビルドできます。

```sh
python3 build.py
python3 verify.py
python3 pack_worker.py
node preview.mjs
```

Windows で Python ランチャーを使う場合は `python3` を `py -3` に置き換えてください。

本文の200字は収録先を決める編集上の目安です。見出し、絵文字、相性相手の引用、個人別の得点・コメント、料理の数値を除き、タイプ自身の紹介、解説、長所、助言、称号の必殺技・弱点を数えます。200字未満は診断ページの `#type-<slug>` に全文を置きます。200字以上は専用ページを生成し、同じデータから共有先、パンくず、メタ情報、サイトマップを更新します。短文の共有カードは診断ページのタイトルと画像を使います。

## 運営者情報

運営者名と問い合わせ先は未定です。`settings.json` の `operator` に公開名、`contact` に `mailto:` で始まるメールアドレスまたは実在する HTTPS のフォームURLを入れます。`purpose` は制作理由の文案、`revision` は改定日です。確認版は改定日を「改定案の作成日」として掲載します。

公開時の表示を手元で確認するには `python3 build.py --release` を使います。運営者名または窓口が空の場合は停止します。このコマンドも `pack_worker.py` もローカルファイルを生成するだけです。広告枠、広告スクリプト、自動デプロイや審査申請の設定は含んでいません。

## 差分

配布ZIPの `review/changes.patch` は本番基準からのソース差分です。`review/shindan-park.bundle` には基準と改修の両ブランチが入っています。Gitで比較する場合は、次のようにローカルに展開できます。

```sh
git clone -b review/adsense-zukan review/shindan-park.bundle shindan-history
git -C shindan-history diff origin/published...HEAD
```

## 2026年12月6日の変更

- 24問の「あなたは何サイコパス？」は公開を休止しました。`data/psychopathy.json` と `site/quiz/psychopathy/index.html` は残してあります。戻すときは `data/order.json` と `data/hiroba.json`（もしも広場）に `psychopathy` を加えます。
- トップの絞り込みボタン（`filters.js`）は、4つの広場へ移動するリンクに置き換えました。リンクは `data/hiroba.json` から生成します。
- 診断名の「診断」の前のすき間、カードの小ラベル、漢字とひらがなの使い分けをそろえました。
- チケットの絵（`ticket.svg`）と共有画像（`zukan-og.png`）の表記を「HIMITSU ZUKAN」に変えました。
- 公開用の `_worker.js` は `python3 build.py --release && python3 verify.py && python3 pack_worker.py` で `worker/` に出力します。Cloudflare の管理画面からアップロードする場合は、`_worker.js` だけを入れた ZIP を使います。
