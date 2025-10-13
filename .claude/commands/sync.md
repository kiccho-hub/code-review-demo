GitHub IssuesとTASKS.mdの進捗状況を完全同期してください。

## 目的

GitHub Issuesの最新状態（Open/Closed）をTASKS.mdに反映し、両者の整合性を保ちます。

## 実行手順

### Step 1: Task-Managerエージェントによる完全同期

**task-managerエージェントに以下をリクエスト**:

```
GitHub IssuesとTASKS.mdの完全同期を実行してください。

【実施内容】

1. **最新のGitHub Issues状態を取得**
   ```bash
   gh issue list --state all --limit 50 --json number,title,state,closedAt
   ```

2. **TASKS.mdの現在の状態を読み取り**
   - 各Phaseのステータス（🔵/✅）
   - 完了日
   - 進捗率

3. **不一致を検出して修正**
   - GitHub Issue "CLOSED" but TASKS.md "🔵 Open" → TASKS.mdを✅ Closedに更新
   - GitHub Issue "OPEN" but TASKS.md "✅ Closed" → 警告を表示（異常ケース）
   - 完了日が未記入 → GitHub IssueのclosedAtから取得して記入
   - 進捗率を再計算（完了Issue数 / 全Issue数）

4. **TASKS.mdを更新**
   - 最終更新日時を現在時刻に更新
   - 不一致があった全てのPhaseを修正
   - Phase別サマリー、日別スケジュール、Phase別タスク一覧のすべてを更新
   - 進捗率を正確に計算（例: 1/20 = 5%）

5. **変更をコミット・プッシュ**
   ```bash
   git add TASKS.md
   git commit -m "docs: Sync TASKS.md with GitHub Issues

   Updated status for Phase(s): [Phase番号リスト]
   Progress: [X]/20 Issues completed ([XX]%)

   🤖 Generated with [Claude Code](https://claude.com/claude-code)

   Co-Authored-By: Claude <noreply@anthropic.com>"
   git push origin main
   ```

6. **同期結果レポート**
   - 更新されたPhase一覧
   - 現在の進捗率
   - GitHub IssuesとTASKS.mdの整合性状態
```

**重要**: PR番号やIssue番号を指定する必要はありません。task-managerが**全体の同期状態を自動チェック**して必要な更新を行います。

## 注意事項

### Task-Manager使用に関して
- **GitHub Issuesが正（source of truth）**: TASKS.mdはGitHub Issuesに合わせて更新される
- task-managerが**全体の同期状態を自動チェック**して必要な更新を実施
- PR番号やIssue番号を個別に指定する必要なし（完全自動同期）
- 手動でTASKS.mdを編集しない（task-managerが自動更新）

### 実行タイミング
- PRマージ後（`/merge`実行後）
- 定期的な進捗確認時
- GitHub IssuesとTASKS.mdの不一致を発見した時
- 手動でGitHub Issueをクローズした後

### コマンドの役割分担

- **`/merge`**: ローカル環境の同期（ブランチ管理）
- **`/sync`**: GitHub Issues ↔ TASKS.mdの進捗同期（このコマンド）

## 期待される出力

```
✅ GitHub Issues ↔ TASKS.md 同期完了

【Task-Manager完全同期結果】
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

更新されたPhase:
  - Phase 3 (#16): 🔵 Open → ✅ Closed (2025-10-15)
  - Phase 7 (#20): 🔵 Open → ✅ Closed (2025-10-19)

進捗状況:
  - 完了: 3/20 Issues (15%)
  - Open: 17 Issues
  - Closed: 3 Issues

TASKS.md更新内容:
  ✅ 最終更新日時を更新
  ✅ 日別スケジュール表を更新 (3箇所)
  ✅ Phase別サマリー表を更新 (2箇所)
  ✅ 各Phase詳細セクションを更新 (2箇所)
  ✅ 進捗率を再計算 (0% → 15%)

Git操作:
  ✅ TASKS.mdをコミット
  ✅ mainブランチにプッシュ完了

整合性チェック: ✅ GitHub Issues ↔ TASKS.md 完全一致
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

【最終状態】
GitHub Issues: 17 Open / 3 Closed
TASKS.md: 17 🔵 / 3 ✅
同期状態: ✅ 完全一致
```

## 同期が不要な場合

以下の場合、task-managerは「同期不要」と報告します：

```
✅ 同期チェック完了

【結果】
GitHub Issues ↔ TASKS.md: すでに完全一致
更新の必要なし

【現在の状態】
GitHub Issues: 17 Open / 3 Closed
TASKS.md: 17 🔵 / 3 ✅
進捗率: 15% (3/20 Issues)
```
