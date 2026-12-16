---
published: false
---
# みんなパーク 開発ルール

- 正式ソースはこのリポジトリ。main を直接編集せず、作業ブランチで変更し、差分・チェックを確認してから main に反映する。
- コミットの author と committer は minnapark 名義とリポジトリ既存の承認済みメール設定を使用する。個人名義や個人メール、秘密情報を含めない。
- 公開前に `python3 qa/privacy_audit.py`、`python3 qa/static_links.py`、`node qa/browser_smoke.cjs` を実行する（依存関係と実行方法は既存 Release candidate checks を参照）。チェックを弱めない。
- Cloudflare Pages 用サイトは `_sites/<サイト名>/`。GitHub Pages の公開対象に加えない。`.nojekyll` は追加しない。
- 既存 Cloudflare プロジェクトと URL、本番ブランチを維持する。新設・削除・改名・Git連携への変更をしない。
- 本番とプレビューは `.github/workflows/deploy-pages-sites.yml` からのみデプロイする。PCや作業環境から Wrangler を直接実行しない。ダッシュボードへの直接アップロードもしない。
- `_sites/README.md` の編集・ビルド手順に従い、生成物も同期する。`python3 qa/pages_sites.py all` を追加で実行する。本番デプロイは main のみ。トークンの値を表示・取得・保存・コミットしない。
- アプリとポータル、既存ワークフローを無関係な変更で壊さない。サイトの内容・デザイン変更は別案件として扱う。
