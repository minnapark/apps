# Cloudflare Pages サイトのソースとデプロイ

既存の Direct Upload プロジェクト。GitHub Pages にはこのディレクトリを公開しない。

| サイト | プロジェクト名 | 本番 URL | 本番ブランチ |
|---|---|---|---|
| ひみつのタイプ図鑑 | shindan-park | https://shindan-park-bgq.pages.dev/ | main |
| 相性コンパス | aisho-compass | https://aisho-compass.pages.dev/ | main |
| 桁外れ | ketahazure | https://ketahazure.pages.dev/ | main |

## 編集元と出力先

- `shindan-park/`：本番 Worker に格納されていた44ファイルを復元。`_source/` はローカル Git の `review/polish-1206`、コミット `16d6695` のソース。`cd _sites/shindan-park/_source` で `python3 build.py --release && python3 verify.py && python3 pack_worker.py` を実行。`dist/` 内の生成物をサイト直下へ同期（削除された公開ページも除去）し、`worker/_worker.js` をサイト直下の `_worker.js` にコピーする。初回は配布済み Worker の原本を保管しており、再生成との差は gzip 圧縮表現のみ。展開内容とハンドラーが一致することを検証する。
- `aisho-compass/`：本番から取得した7ファイルに、2026-12-17 追加の `shikumi.html`（計算のしくみ）を加えた8ファイル。元の ZIP `aisho-compass-adsense-20261111.zip` の4 HTMLは所有権メタタグの有無だけが異なる。元の Worker は `_source/original-worker.js` に保管し、現行のファイルを `python3 _sites/aisho-compass/_source/pack.py` で `_worker.js` に格納する。ページを追加したときは `pack.py` の `routes` にも追加する（追加しないと固定デプロイへフォールバックして404になる）。既知の GET パスは取得した本番の本文を返し、未確認パスや GET 以外は元の Worker と同じ固定デプロイ `d31296a9.aisho-compass.pages.dev` にフォールバックする。既存固定デプロイを削除しないこと。
- `ketahazure/`：現行の `ketahazure-site.zip` の14ファイル。`games/ketahazure/` とは別の本番専用コピーであり、混同しない。ビルド不要。
- `_source/` は編集用で、Actions の一時作業領域から退避して公開しない。`_evidence/` は移行前の公開 URL に対する SHA-256 記録。`_headers`、`_redirects` は ZIP と公開レスポンスから確認できなかったため新造していない。所有権確認は既存 HTML 内のメタタグ及び ads.txt を保持する。

## デプロイ

1. 作業ブランチで変更、公開用出力を更新、`qa/privacy_audit.py`、`qa/static_links.py`、`qa/browser_smoke.cjs`、`python3 qa/pages_sites.py all` を実行。
2. 作業ブランチの push は変更サイトのプレビュー、本番は main への反映後に限る。Cloudflare Pages プロジェクトは既存のまま利用する。
3. GitHub Actions の Deploy Cloudflare Pages sites で Run workflow、対象サイトと preview / production を選択。production は main のみ。main から preview を選んだ場合は一意なプレビュー名になる。
4. 最初に GitHub の Actions Secrets に `CLOUDFLARE_API_TOKEN` と `CLOUDFLARE_ACCOUNT_ID` を所有者が登録する。トークン権限は Account / Cloudflare Pages / Edit、対象アカウントのみに限定。未登録時は警告だけでデプロイしない。
5. 本番公開後の自動 SHA-256 確認に加え、移行初回は `python3 qa/pages_sites.py all --remote --baseline` で従前公開内容との一致も確認する。秘密情報は不要。

既存 URL、プロジェクト、AdSense確認設定を維持する。ダッシュボードから直接アップロードしたり、ローカル Wrangler でデプロイしたりしない。直接アップロード方式から Git 連携には切り替えない。
