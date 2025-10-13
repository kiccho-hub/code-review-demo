PRがマージされた後、task-managerエージェントを使用してマージ処理を行い、GitHub IssuesとTASKS.mdを同期してください。

## 実行手順

### Step 1: Task-Managerエージェントを起動してマージ処理

**task-managerエージェントに以下をリクエスト**:

マージされたPRに関連するGitHub Issueをクローズし、TASKS.mdを更新してください。

**実施内容**:
1. マージされたPRに関連するGitHub Issue番号を特定
2. そのIssueをクローズ（`gh issue close` コマンド使用）
3. TASKS.mdの該当タスクのステータスを🟢完了に更新
4. 完了日を記入
5. 進捗率を更新
6. GitHub IssuesとTASKS.mdの同期状態を確認・報告

**情報**:
- マージされたPR: #[PR番号]
- 関連Issue: #[Issue番号]（判明している場合）

### Step 2: ローカル環境のクリーンアップ

task-managerの処理完了後、以下を実行:

1. **mainブランチに切り替え**:
   ```bash
   git checkout main
   ```

2. **リモートの変更をプル**:
   ```bash
   git pull origin main
   ```
   ※ TASKS.mdの更新を含む最新の変更を取得

3. **マージ済みブランチの確認**:
   ```bash
   git branch --merged
   ```
   mainブランチ以外のマージ済みブランチをリストアップ

4. **不要なブランチの削除**:
   ```bash
   # ローカルブランチ削除
   git branch -d <ブランチ名>

   # リモートブランチ削除
   git push origin --delete <ブランチ名>
   ```

5. **リモートブランチの同期**:
   ```bash
   git fetch --prune
   ```

6. **最終確認**:
   ```bash
   git status
   git branch -a
   ```

### Step 3: 同期結果の確認

task-managerから以下の情報を確認:
- ✅ GitHub Issue #[番号] がクローズされたこと
- ✅ TASKS.mdが更新されたこと（ステータス・完了日・進捗率）
- ✅ GitHub IssuesとTASKS.mdの同期状態
- ⚠️ 同期に関する問題があれば報告

## 注意事項

### Task-Manager使用に関して
- **GitHub Issuesが正（source of truth）**: TASKS.mdはGitHub Issuesに合わせて更新される
- task-managerが自動的にステータス同期とIssueクローズを実施
- 手動でIssueをクローズしたりTASKS.mdを編集したりしない

### ブランチ削除に関して
- mainブランチ以外のマージ済みブランチのみを削除する
- マージされていないブランチは削除しない（警告を表示）
- 削除前にユーザーに確認を求める場合がある

## 期待される出力

```
✅ マージ処理完了

【Task-Manager実行結果】
- GitHub Issue #XX をクローズしました
- TASKS.md を更新しました
  - Phase X.X: 🟢完了
  - 完了日: YYYY-MM-DD
  - 進捗率: XX/130 タスク完了 (XX%)

【ローカル環境クリーンアップ】
- mainブランチに切り替え: ✅
- 最新の変更をプル: ✅
- マージ済みブランチ削除:
  - ローカル: feature/xxx-xxx ✅
  - リモート: feature/xxx-xxx ✅
- リモートブランチ同期: ✅

【同期状態】
- GitHub Issues: Open XX件、Closed XX件
- TASKS.md: 🔵 XX件、🟡 XX件、🟢 XX件
- 同期状態: ✅ 整合性あり
```
