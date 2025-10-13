PRがマージされた後、task-managerエージェントを使用してGitHub IssuesとTASKS.mdの完全同期を実行してください。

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
- ✅ 全GitHub Issuesの状態チェック完了
- ✅ TASKS.mdとの不一致を検出・修正完了
- ✅ 更新されたPhase一覧（例: Phase 0, Phase 5）
- ✅ 進捗率更新完了（例: 3/20 = 15%）
- ✅ TASKS.mdのコミット・プッシュ完了
- ⚠️ 異常な不一致があれば警告表示

## 注意事項

### Task-Manager使用に関して
- **GitHub Issuesが正（source of truth）**: TASKS.mdはGitHub Issuesに合わせて更新される
- task-managerが**全体の同期状態を自動チェック**して必要な更新を実施
- PR番号やIssue番号を個別に指定する必要なし（完全自動同期）
- 手動でTASKS.mdを編集しない（task-managerが自動更新）

### ブランチ削除に関して
- mainブランチ以外のマージ済みブランチのみを削除する
- マージされていないブランチは削除しない（警告を表示）
- 削除前にユーザーに確認を求める場合がある

## 期待される出力

```
✅ マージ処理完了

【Task-Manager完全同期結果】
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
GitHub Issues ↔ TASKS.md 同期完了

更新されたPhase:
  - Phase 3 (#16): 🔵 Open → ✅ Closed (2025-10-15)
  - Phase 7 (#20): 🔵 Open → ✅ Closed (2025-10-19)

進捗状況:
  - 完了: 3/20 Issues (15%)
  - Open: 17 Issues
  - Closed: 3 Issues

TASKS.md更新内容:
  ✅ 最終更新日時を更新
  ✅ 日別スケジュール表を更新
  ✅ Phase別サマリー表を更新
  ✅ 各Phase詳細セクションを更新
  ✅ 進捗率を再計算

Git操作:
  ✅ TASKS.mdをコミット
  ✅ mainブランチにプッシュ完了

整合性チェック: ✅ GitHub Issues ↔ TASKS.md 完全一致
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

【ローカル環境クリーンアップ】
- mainブランチに切り替え: ✅
- 最新の変更をプル: ✅
- マージ済みブランチ削除:
  - ローカル: feature/xxx-xxx ✅
  - リモート: feature/xxx-xxx ✅
- リモートブランチ同期: ✅

【最終状態】
GitHub Issues: 17 Open / 3 Closed
TASKS.md: 17 🔵 / 3 ✅
同期状態: ✅ 完全一致
```
