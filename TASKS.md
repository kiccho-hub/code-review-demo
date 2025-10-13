# MVP開発タスク管理 - GitHub Issues連携ダッシュボード

**最終更新**: 2025-10-13 19:00 JST
**目的**: GitHub Issuesで管理されているタスクの進捗を一目で把握するためのダッシュボード
**GitHub Issues**: https://github.com/kiccho-hub/code-review-demo/issues

---

## 📌 重要な運用ルール

### GitHub Issues ↔ TASKS.md 同期ルール

1. **全てのタスクはGitHub Issuesで管理**
   - タスクの作成・更新・完了はGitHub Issuesで行う
   - このTASKS.mdはGitHub Issuesのミラー（読み取り専用ダッシュボード）

2. **PR マージ後の同期手順**
   ```bash
   # PRマージ後、必ず以下を実行
   1. GitHub IssuesでタスクをCloseする
   2. gh issue list で最新状態を確認
   3. TASKS.mdの該当Phaseのステータスを更新
      - 🔵 Open → ✅ Closed
      - Issue番号とリンクを最新化
   ```

3. **手動作業が必要なタスク**
   - 各Issue内の「📝 注意事項」セクションに記載
   - 手動作業が必要な場合は、Issue内に詳細な手順を記載

---

## 📊 開発スケジュールと進捗サマリー

### 開発期間・工数
**開発期間**: 10/14 (月) 〜 10/25 (金) = 12日間
**1日の開発時間**: 2.5時間
**総開発時間**: 30時間
**進捗率**: 10% (2/20 Issues完了)

### 日別スケジュール

| 日付 | 曜日 | Phase | 開発時間 | 累積時間 | Issue | ステータス | 完了日 |
|------|------|-------|---------|---------|-------|-----------|--------|
| 10/14 | 月 | Phase 0 | 0.5h | 0.5h | [#13](https://github.com/kiccho-hub/code-review-demo/issues/13) | ✅ Closed | 2025-10-13 |
| 10/14 | 月 | Phase 1 | 2.0h | 2.5h | [#14](https://github.com/kiccho-hub/code-review-demo/issues/14) | ✅ Closed | 2025-10-13 |
| 10/15 | 火 | Phase 2 | 2.5h | 5.0h | [#15](https://github.com/kiccho-hub/code-review-demo/issues/15) | 🔵 Open | - |
| 10/16 | 水 | Phase 3 | 2.5h | 7.5h | [#16](https://github.com/kiccho-hub/code-review-demo/issues/16) | 🔵 Open | - |
| 10/17 | 木 | Phase 4 | 1.5h | 9.0h | [#17](https://github.com/kiccho-hub/code-review-demo/issues/17) | 🔵 Open | - |
| 10/17 | 木 | Phase 5 | 1.0h | 10.0h | [#18](https://github.com/kiccho-hub/code-review-demo/issues/18) | 🔵 Open | - |
| 10/18 | 金 | Phase 5 | 1.5h | 11.5h | [#18](https://github.com/kiccho-hub/code-review-demo/issues/18) | 🔵 Open | - |
| 10/18 | 金 | Phase 6 | 1.0h | 12.5h | [#19](https://github.com/kiccho-hub/code-review-demo/issues/19) | 🔵 Open | - |
| 10/19 | 土 | Phase 6 | 0.5h | 13.0h | [#19](https://github.com/kiccho-hub/code-review-demo/issues/19) | 🔵 Open | - |
| 10/19 | 土 | Phase 7 | 2.5h | 15.5h | [#20](https://github.com/kiccho-hub/code-review-demo/issues/20) | 🔵 Open | - |
| 10/20 | 日 | Phase 7 | 1.0h | 16.5h | [#20](https://github.com/kiccho-hub/code-review-demo/issues/20) | 🔵 Open | - |
| 10/20 | 日 | Phase 8 | 2.0h | 18.5h | [#21](https://github.com/kiccho-hub/code-review-demo/issues/21) | 🔵 Open | - |
| 10/21 | 月 | Phase 9 | 1.5h | 20.0h | [#22](https://github.com/kiccho-hub/code-review-demo/issues/22) | 🔵 Open | - |
| 10/21 | 月 | Phase 10 | 1.0h | 21.0h | [#23](https://github.com/kiccho-hub/code-review-demo/issues/23) | 🔵 Open | - |
| 10/22 | 火 | Phase 10 | 1.5h | 22.5h | [#23](https://github.com/kiccho-hub/code-review-demo/issues/23) | 🔵 Open | - |
| 10/22 | 火 | Phase 11 | 1.0h | 23.5h | [#24](https://github.com/kiccho-hub/code-review-demo/issues/24) | 🔵 Open | - |
| 10/23 | 水 | Phase 11 | 1.5h | 25.0h | [#24](https://github.com/kiccho-hub/code-review-demo/issues/24) | 🔵 Open | - |
| 10/23 | 水 | Phase 12 | 1.0h | 26.0h | [#25](https://github.com/kiccho-hub/code-review-demo/issues/25) | 🔵 Open | - |
| 10/24 | 木 | Phase 12 | 0.5h | 26.5h | [#25](https://github.com/kiccho-hub/code-review-demo/issues/25) | 🔵 Open | - |
| 10/24 | 木 | Phase 13 | 1.0h | 27.5h | [#26](https://github.com/kiccho-hub/code-review-demo/issues/26) | 🔵 Open | - |
| 10/24 | 木 | Phase 14 | 1.0h | 28.5h | [#27](https://github.com/kiccho-hub/code-review-demo/issues/27) | 🔵 Open | - |
| 10/25 | 金 | Phase 14 | 0.5h | 29.0h | [#27](https://github.com/kiccho-hub/code-review-demo/issues/27) | 🔵 Open | - |
| 10/25 | 金 | Phase 15 | 1.5h | 30.5h | [#28](https://github.com/kiccho-hub/code-review-demo/issues/28) | 🔵 Open | - |
| 10/25 | 金 | Phase 16-19 | 2.0h | 32.5h | [#29-32](https://github.com/kiccho-hub/code-review-demo/issues) | 🔵 Open | - |

### Phase別サマリー

| Phase | Issue | タイトル | 見積工数 | ステータス | 完了日 |
|-------|-------|---------|---------|-----------|--------|
| Phase 0 | [#13](https://github.com/kiccho-hub/code-review-demo/issues/13) | プロジェクト準備 | 0.5h | ✅ Closed | 2025-10-13 |
| Phase 1 | [#14](https://github.com/kiccho-hub/code-review-demo/issues/14) | 開発環境セットアップ | 2.0h | ✅ Closed | 2025-10-13 |
| Phase 2 | [#15](https://github.com/kiccho-hub/code-review-demo/issues/15) | データベース基盤 | 2.5h | 🔵 Open | - |
| Phase 3 | [#16](https://github.com/kiccho-hub/code-review-demo/issues/16) | 認証基盤（簡易版） | 2.5h | 🔵 Open | - |
| Phase 4 | [#17](https://github.com/kiccho-hub/code-review-demo/issues/17) | APIキー管理（簡易版） | 1.5h | 🔵 Open | - |
| Phase 5 | [#18](https://github.com/kiccho-hub/code-review-demo/issues/18) | バックエンドAPI基盤 | 2.5h | 🔵 Open | - |
| Phase 6 | [#19](https://github.com/kiccho-hub/code-review-demo/issues/19) | セキュリティ基盤 | 1.5h | 🔵 Open | - |
| Phase 7 | [#20](https://github.com/kiccho-hub/code-review-demo/issues/20) | フロントエンド基盤 | 3.5h | 🔵 Open | - |
| Phase 8 | [#21](https://github.com/kiccho-hub/code-review-demo/issues/21) | ページ実装 | 2.0h | 🔵 Open | - |
| Phase 9 | [#22](https://github.com/kiccho-hub/code-review-demo/issues/22) | モデル選択機能 | 1.5h | 🔵 Open | - |
| Phase 10 | [#23](https://github.com/kiccho-hub/code-review-demo/issues/23) | レビュー機能実装 | 2.5h | 🔵 Open | - |
| Phase 11 | [#24](https://github.com/kiccho-hub/code-review-demo/issues/24) | TinySwallow統合 | 2.5h | 🔵 Open | - |
| Phase 12 | [#25](https://github.com/kiccho-hub/code-review-demo/issues/25) | データ永続化 | 1.5h | 🔵 Open | - |
| Phase 13 | [#26](https://github.com/kiccho-hub/code-review-demo/issues/26) | オンライン/オフライン対応 | 1.0h | 🔵 Open | - |
| Phase 14 | [#27](https://github.com/kiccho-hub/code-review-demo/issues/27) | エラーハンドリング・UX | 1.5h | 🔵 Open | - |
| Phase 15 | [#28](https://github.com/kiccho-hub/code-review-demo/issues/28) | テスト実装 | 1.5h | 🔵 Open | - |
| Phase 16 | [#29](https://github.com/kiccho-hub/code-review-demo/issues/29) | ローカル統合テスト | 0.5h | 🔵 Open | - |
| Phase 17 | [#30](https://github.com/kiccho-hub/code-review-demo/issues/30) | ドキュメント整備 | 0.5h | 🔵 Open | - |
| Phase 18 | [#31](https://github.com/kiccho-hub/code-review-demo/issues/31) | コードレビュー・品質チェック | 0.5h | 🔵 Open | - |
| Phase 19 | [#32](https://github.com/kiccho-hub/code-review-demo/issues/32) | MVP完成・統合確認 | 0.5h | 🔵 Open | - |
| **合計** | **20 Issues** | - | **31.5h** | **2 Closed** | **-** |

### PR マージ後の同期手順

**PRマージ後、以下を必ず実行**:

```bash
# 1. GitHub IssuesでタスクをClose
gh issue close <issue_number> --comment "Phase完了: PR #XX でマージ済み"

# 2. 最新のIssue状態を確認
gh issue list --limit 100 --json number,title,state

# 3. TASKS.mdを更新
# - 該当Phaseのステータス: 🔵 Open → ✅ Closed
# - 完了日を記入
# - 進捗率を更新

# 4. 変更をコミット
git add TASKS.md
git commit -m "docs: Update TASKS.md - Phase X completed"
git push
```

---

## 🎯 Phase別タスク一覧（GitHub Issues連携）

### Phase 0: プロジェクト準備 ✅
| Issue | ステータス | 予定日 | 見積工数 | 完了日 | GitHub Issue |
|-------|-----------|--------|---------|--------|-------------|
| #13 | ✅ Closed | 10/14 (月) | 0.5h | 2025-10-13 | [Phase 0: プロジェクト準備](https://github.com/kiccho-hub/code-review-demo/issues/13) |

**タスク概要**:
- .gitignore 確認・更新
- README.md にローカル開発手順セクション追加

**完了内容**:
- PR #35でマージ完了
- .gitignoreにNode.js、Python、Docker関連の除外パターン追加
- README.mdにローカル開発環境セットアップセクション追加

---

### Phase 1: 開発環境セットアップ ✅
| Issue | ステータス | 予定日 | 見積工数 | 完了日 | GitHub Issue |
|-------|-----------|--------|---------|--------|-------------|
| #14 | ✅ Closed | 10/14 (月) | 2.0h | 2025-10-13 | [Phase 1: 開発環境セットアップ](https://github.com/kiccho-hub/code-review-demo/issues/14) |

**タスク概要**:
- Node.js 18+、Python 3.11+、Docker確認
- Next.js 15 / FastAPI プロジェクト初期化
- Biome/Ruff設定、docker-compose.yml作成

**完了内容**:
- PR #37でマージ完了
- Next.js 15プロジェクト初期化（App Router、React 19）
- FastAPIプロジェクト初期化
- Biome/Ruff設定完了
- docker-compose.yml作成（PostgreSQL 15）
- ローカル開発環境セットアップガイド整備

---

### Phase 2: データベース基盤
| Issue | ステータス | 予定日 | 見積工数 | GitHub Issue |
|-------|-----------|--------|---------|-------------|
| #15 | 🔵 Open | 10/15 (火) | 2.5h | [Phase 2: データベース基盤](https://github.com/kiccho-hub/code-review-demo/issues/15) |

**タスク概要**:
- SQLAlchemy 2.0 / Alembic セットアップ
- テーブル定義（users, chat_sessions, messages）
- CASCADE設定、マイグレーション作成・適用

---

### Phase 3: 認証基盤（簡易版：ローカル開発）
| Issue | ステータス | 予定日 | 見積工数 | GitHub Issue |
|-------|-----------|--------|---------|-------------|
| #16 | 🔵 Open | 10/16 (水) | 2.5h | [Phase 3: 認証基盤（簡易版：ローカル開発）](https://github.com/kiccho-hub/code-review-demo/issues/16) |

**タスク概要**:
- NextAuth.js / Google OAuth 2.0 設定
- JWT検証、依存性注入

**⚠️ 手動作業**: Google Cloud ConsoleでOAuth 2.0クライアントID作成、.env.local設定

---

### Phase 4: APIキー管理（簡易版：環境変数、後でKMS移行）
| Issue | ステータス | 予定日 | 見積工数 | GitHub Issue |
|-------|-----------|--------|---------|-------------|
| #17 | 🔵 Open | 10/17 (木) | 1.5h | [Phase 4: APIキー管理（簡易版：環境変数、後でKMS移行）](https://github.com/kiccho-hub/code-review-demo/issues/17) |

**タスク概要**:
- APIキー登録・取得・削除API実装
- OpenAI疎通確認
- フロントエンドAPIキー管理UI

**⚠️ 手動作業**: テスト用OpenAI APIキー取得（開発用のみ）

---

### Phase 5: バックエンドAPI基盤
| Issue | ステータス | 予定日 | 見積工数 | GitHub Issue |
|-------|-----------|--------|---------|-------------|
| #18 | 🔵 Open | 10/17-18 | 2.5h | [Phase 5: バックエンドAPI基盤](https://github.com/kiccho-hub/code-review-demo/issues/18) |

**タスク概要**:
- FastAPI CORS設定、入力サニタイズ
- Rate Limiting、OpenAI APIプロキシ
- Server-Sent Events (SSE) ストリーミング

---

### Phase 6: セキュリティ基盤（ローカル開発版）
| Issue | ステータス | 予定日 | 見積工数 | GitHub Issue |
|-------|-----------|--------|---------|-------------|
| #19 | 🔵 Open | 10/18-19 | 1.5h | [Phase 6: セキュリティ基盤（ローカル開発版）](https://github.com/kiccho-hub/code-review-demo/issues/19) |

**タスク概要**:
- XSS対策（DOMPurify）
- CSRF対策（@edge-csrf/nextjs）
- プロンプトインジェクション対策 L1+L3
- 入力バリデーション（Zod）

---

### Phase 7: フロントエンド基盤
| Issue | ステータス | 予定日 | 見積工数 | GitHub Issue |
|-------|-----------|--------|---------|-------------|
| #20 | 🔵 Open | 10/19-20 | 3.5h | [Phase 7: フロントエンド基盤](https://github.com/kiccho-hub/code-review-demo/issues/20) |

**タスク概要**:
- Material-UI v5、テーマ作成
- レイアウトコンポーネント、サイドバー
- Monaco Editor、カスタムフック

---

### Phase 8: ページ実装
| Issue | ステータス | 予定日 | 見積工数 | GitHub Issue |
|-------|-----------|--------|---------|-------------|
| #21 | 🔵 Open | 10/20 (日) | 2.0h | [Phase 8: ページ実装](https://github.com/kiccho-hub/code-review-demo/issues/21) |

**タスク概要**:
- /login、/new、/history、/history/[id]、/settings ページ実装

---

### Phase 9: モデル選択機能
| Issue | ステータス | 予定日 | 見積工数 | GitHub Issue |
|-------|-----------|--------|---------|-------------|
| #22 | 🔵 Open | 10/21 (月) | 1.5h | [Phase 9: モデル選択機能](https://github.com/kiccho-hub/code-review-demo/issues/22) |

**タスク概要**:
- TinySwallow/GPT-4o選択UI
- 状態別ロジック（6パターン処理フロー）
- APIキー未登録バナー、オフライン無効化

---

### Phase 10: レビュー機能実装
| Issue | ステータス | 予定日 | 見積工数 | GitHub Issue |
|-------|-----------|--------|---------|-------------|
| #23 | 🔵 Open | 10/21-22 | 2.5h | [Phase 10: レビュー機能実装](https://github.com/kiccho-hub/code-review-demo/issues/23) |

**タスク概要**:
- レビュースタイル選択（解説/レビューモード）
- 文字数制限、言語自動判定
- Markdownレンダリング、改善案生成、Diff Viewer

---

### Phase 11: TinySwallow統合
| Issue | ステータス | 予定日 | 見積工数 | GitHub Issue |
|-------|-----------|--------|---------|-------------|
| #24 | 🔵 Open | 10/22-23 | 2.5h | [Phase 11: TinySwallow統合](https://github.com/kiccho-hub/code-review-demo/issues/24) |

**タスク概要**:
- WebAssemblyライブラリ選定
- モデルダウンロードUI、IndexedDB保存
- ブラウザ内推論、ストリーミング表示

**⚠️ 高リスク**: 時間超過の可能性あり、GPT-4oのみMVP優先も検討

---

### Phase 12: データ永続化
| Issue | ステータス | 予定日 | 見積工数 | GitHub Issue |
|-------|-----------|--------|---------|-------------|
| #25 | 🔵 Open | 10/23-24 | 1.5h | [Phase 12: データ永続化](https://github.com/kiccho-hub/code-review-demo/issues/25) |

**タスク概要**:
- SessionStorage（ゲスト）
- IndexedDB（ログイン）
- 履歴保存・取得・削除API

---

### Phase 13: オンライン/オフライン対応
| Issue | ステータス | 予定日 | 見積工数 | GitHub Issue |
|-------|-----------|--------|---------|-------------|
| #26 | 🔵 Open | 10/24 (木) | 1.0h | [Phase 13: オンライン/オフライン対応](https://github.com/kiccho-hub/code-review-demo/issues/26) |

**タスク概要**:
- navigator.onLine 監視
- オフライン検知バナー、GPT-4o無効化
- オンライン復帰通知

---

### Phase 14: エラーハンドリング・UX
| Issue | ステータス | 予定日 | 見積工数 | GitHub Issue |
|-------|-----------|--------|---------|-------------|
| #27 | 🔵 Open | 10/24 (木) | 1.5h | [Phase 14: エラーハンドリング・UX](https://github.com/kiccho-hub/code-review-demo/issues/27) |

**タスク概要**:
- エラー表示コンポーネント（インライン/モーダル/トースト）
- レート制限エラー、ストリーミング中断処理
- レスポンシブデザイン、タッチ操作対応

---

### Phase 15: テスト実装
| Issue | ステータス | 予定日 | 見積工数 | GitHub Issue |
|-------|-----------|--------|---------|-------------|
| #28 | 🔵 Open | 10/25 (金) | 1.5h | [Phase 15: テスト実装](https://github.com/kiccho-hub/code-review-demo/issues/28) |

**タスク概要**:
- pytest（バックエンド、80%+カバレッジ）
- Playwright（E2E smoke、3-5ケース簡易版）

**⚠️ スコープ調整**: E2Eテストは時間制約から削減推奨

---

### Phase 16: ローカル統合テスト
| Issue | ステータス | 予定日 | 見積工数 | GitHub Issue |
|-------|-----------|--------|---------|-------------|
| #29 | 🔵 Open | 10/25 (金) | 0.5h | [Phase 16: ローカル統合テスト](https://github.com/kiccho-hub/code-review-demo/issues/29) |

**タスク概要**:
- docker-compose、Frontend、Backend 起動確認
- 手動E2Eシナリオテスト

**⚠️ 手動作業**: 全機能の手動テスト実行

---

### Phase 17: ドキュメント整備
| Issue | ステータス | 予定日 | 見積工数 | GitHub Issue |
|-------|-----------|--------|---------|-------------|
| #30 | 🔵 Open | 10/25 (金) | 0.5h | [Phase 17: ドキュメント整備](https://github.com/kiccho-hub/code-review-demo/issues/30) |

**タスク概要**:
- README.md更新（ローカル開発手順）
- development-guide.md作成
- .env.example作成

---

### Phase 18: コードレビュー・品質チェック
| Issue | ステータス | 予定日 | 見積工数 | GitHub Issue |
|-------|-----------|--------|---------|-------------|
| #31 | 🔵 Open | 10/25 (金) | 0.5h | [Phase 18: コードレビュー・品質チェック](https://github.com/kiccho-hub/code-review-demo/issues/31) |

**タスク概要**:
- Biome/Ruffフォーマット確認
- spec-compliance-validator agent実行
- test-guardian agent実行

**⚠️ 手動作業**: Agent実行のみ

---

### Phase 19: MVP完成・統合確認
| Issue | ステータス | 予定日 | 見積工数 | GitHub Issue |
|-------|-----------|--------|---------|-------------|
| #32 | 🔵 Open | 10/25 (金) | 0.5h | [Phase 19: MVP完成・統合確認](https://github.com/kiccho-hub/code-review-demo/issues/32) |

**タスク概要**:
- 全環境起動確認
- 全機能動作確認
- MVP完成確認

---

## ⚠️ リスクと対応策

### 🔴 高リスク項目

1. **Phase 11: TinySwallow統合** (2.5h見積もり)
   - **リスク**: WebAssemblyライブラリ選定・統合の不確実性
   - **対応策**: 10/22夕方時点で遅延していれば**Phase 11を10/26以降に延期**し、GPT-4oのみでMVP完成

2. **Phase 15: E2E Smokeテスト** (1.5h見積もり)
   - **リスク**: Playwright 10ケース作成は時間不足
   - **対応策**: **3-5ケースに削減**し、残りは手動E2Eテストで代替

3. **Phase 7: フロントエンド基盤** (3.5h見積もり)
   - **リスク**: MUIコンポーネント12個は多い
   - **対応策**: 必要最低限のコンポーネントのみ実装（Button, Input, Card優先）

---

## 📝 次のアクション

**10/14 (月) から Phase 0 (#13) 開始！**

1. [Phase 0 Issue](https://github.com/kiccho-hub/code-review-demo/issues/13) を確認
2. タスクを実施
3. PR作成・マージ
4. GitHub IssueをClose
5. TASKS.mdを更新

---

**GitHub Issues管理URL**: https://github.com/kiccho-hub/code-review-demo/issues
