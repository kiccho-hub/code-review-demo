# レビュースタイル切り替え問題のデバッグログ追加

## 修正内容

レビュースタイル（Review/Explain）切り替え時にレスポンスが表示されなくなる問題を調査するため、包括的なデバッグログを追加しました。

## 追加したデバッグログ

### 1. `handleReviewStyleChange`（244-291行目）

**追加ログ**:
- レビュースタイル変更前後の値
- `messages`配列の内容（変更前）
- `setMessages`内の`prev`配列の内容と長さ
- 新しいシステムプロンプトの内容
- 更新後の`messages`配列

**エラーハンドリング追加**:
- `prev.length === 0`の場合の警告とフォールバック処理

### 2. `handleSendMessage`（306-469行目）

**追加ログ**:
- 関数開始・終了の明示的なログ
- 入力コンテンツ
- 現在の`messages`状態と長さ
- 作成されたユーザーメッセージ
- `updatedMessages`（ユーザーメッセージ追加後）の内容と長さ
- 検出された言語
- `isFirstMessage`の判定結果
- システムプロンプト（`updatedMessages[0]`）の内容と検証
- AIに送信する`messagesForAI`配列の内容と長さ

**エラーハンドリング追加**:
- システムプロンプトの存在確認
- システムプロンプトのrole検証
- 不正な配列構造の場合はエラーをスロー

## デバッグ手順

### 1. ブラウザコンソールを開く

1. フロントエンドにアクセス: http://localhost:3000/new
2. F12キーを押してDevToolsを開く
3. Consoleタブを選択

### 2. レビュースタイル切り替えテスト

#### テストシナリオ1: Review → Explain

1. **初期状態**:
   - ページを開く
   - Review モードであることを確認

2. **最初のコード送信（Reviewモード）**:
   - コードを入力（例: `function test() { return 1; }`）
   - 送信ボタンをクリック
   - コンソールログを確認:
     - `=== handleSendMessage Start ===`
     - `messages.length: 1`（システムプロンプトのみ）
     - `Is first message: true`
     - `messagesForAI.length: 2`（システム + ユーザー）
   - ✅ レスポンスが正常に表示されることを確認

3. **Explainモードに切り替え**:
   - Review Style Selectorで「Explain」を選択
   - コンソールログを確認:
     - `=== handleReviewStyleChange Start ===`
     - `Previous review style: review`
     - `New review style: explain`
     - `Current messages before change: [...]`（システム + ユーザー + アシスタント）
     - `prev.length: 3`（または現在のメッセージ数）
     - `Updated messages after style change: [...]`（システムプロンプトが新しいものに置き換わっている）

4. **新しいコード送信（Explainモード）**:
   - 新しいコードを入力
   - 送信ボタンをクリック
   - コンソールログを確認:
     - `=== handleSendMessage Start ===`
     - `messages.length: 3`（システム + ユーザー + アシスタント）
     - `Is first message: false`
     - `System prompt (updatedMessages[0]): {...}`（EXPLAINモードのプロンプト）
     - `messagesForAI.length: 4`（システム + 前回ユーザー + 前回アシスタント + 新ユーザー）
   - ✅ レスポンスが正常に表示されることを確認

#### テストシナリオ2: Explain → Review

1. **Explainモードで開始**:
   - Review Style Selectorで「Explain」を選択
   - コードを送信
   - レスポンスを確認

2. **Reviewモードに切り替え**:
   - Review Style Selectorで「Review」を選択
   - コンソールログを確認
   - 新しいコードを送信
   - ✅ レスポンスが正常に表示されることを確認

### 3. 問題の原因特定

コンソールログから以下を確認:

#### 確認ポイント1: システムプロンプトの置き換え

```
=== handleReviewStyleChange Start ===
Previous review style: review
New review style: explain
Current messages before change: Array(3)
  0: {id: 'system-prompt', role: 'system', content: 'REVIEW用プロンプト...'}
  1: {id: 'user-...', role: 'user', content: 'function test() {...}'}
  2: {id: 'assistant-...', role: 'assistant', content: 'レビュー結果...'}

Messages array in setter (prev): Array(3)
prev.length: 3

New system prompt: {id: 'system-prompt', role: 'system', content: 'EXPLAIN用プロンプト...'}

Updated messages after style change: Array(3)
  0: {id: 'system-prompt', role: 'system', content: 'EXPLAIN用プロンプト...'}  ← 更新された
  1: {id: 'user-...', role: 'user', content: 'function test() {...}'}
  2: {id: 'assistant-...', role: 'assistant', content: 'レビュー結果...'}
```

✅ 期待: システムプロンプト（index 0）のみが置き換わり、残りのメッセージは保持される
❌ 問題: 配列が空になる、または順序が壊れる

#### 確認ポイント2: メッセージ送信時のシステムプロンプト

```
=== handleSendMessage Start ===
Current messages state: Array(3)
  0: {id: 'system-prompt', role: 'system', content: 'EXPLAIN用プロンプト...'}
  1: {id: 'user-...', role: 'user', content: 'function test() {...}'}
  2: {id: 'assistant-...', role: 'assistant', content: 'レビュー結果...'}

Updated messages (with user message): Array(4)
  0: {id: 'system-prompt', role: 'system', content: 'EXPLAIN用プロンプト...'}
  1: {id: 'user-...', role: 'user', content: 'function test() {...}'}
  2: {id: 'assistant-...', role: 'assistant', content: 'レビュー結果...'}
  3: {id: 'user-...', role: 'user', content: '新しいコード'}  ← 追加

System prompt (updatedMessages[0]): {id: 'system-prompt', role: 'system', content: 'EXPLAIN用プロンプト...'}

Messages for AI: Array(4)
  0: {role: 'system', content: 'EXPLAIN用プロンプト...'}
  1: {role: 'user', content: 'function test() {...}'}
  2: {role: 'assistant', content: 'レビュー結果...'}
  3: {role: 'user', content: '新しいコード'}
```

✅ 期待: `messagesForAI`にEXPLAIN用システムプロンプト + 過去の会話 + 新しいユーザーメッセージが含まれる
❌ 問題: システムプロンプトが古いまま、または配列が壊れる

#### 確認ポイント3: エラーメッセージ

以下のエラーが出ていないか確認:

```
Error: Invalid messages array: first message must be system prompt
```

このエラーが出る場合、`updatedMessages[0]`がシステムプロンプトではない状態になっています。

## 想定される問題パターン

### パターン1: React State更新の非同期性

**症状**:
- `handleReviewStyleChange`で`setMessages`を呼んでも、次の`handleSendMessage`で古い`messages`を参照している

**原因**:
- `setMessages`は非同期で実行される
- `reviewStyle`の変更と`messages`の変更が同期していない

**確認方法**:
- `handleSendMessage`開始時の`messages[0].content`を確認
- 新しいシステムプロンプトに置き換わっているか？

### パターン2: messages配列の破壊

**症状**:
- `handleReviewStyleChange`後、`messages.length`が0になる
- または`messages[0].role`が`'system'`ではなくなる

**原因**:
- `prev.slice(1)`が正しく動作していない
- または`setMessages`の更新ロジックにバグがある

**確認方法**:
- `Updated messages after style change`のログを確認
- `messages[0]`がシステムプロンプトか？
- `messages.length`が期待通りか？

### パターン3: isFirstMessageの誤判定

**症状**:
- レビュースタイル切り替え後、`isFirstMessage === true`と判定される

**原因**:
- `messages.length === 1`の判定が、スタイル切り替え直後に誤って`true`になる

**確認方法**:
- `handleSendMessage`内の`Is first message:`ログを確認
- スタイル切り替え後の2回目以降の送信で`false`になっているか？

## 次のステップ

1. 上記のテストシナリオを実行
2. コンソールログから問題パターンを特定
3. 特定されたパターンに応じて修正を実施

## 修正候補

### 候補1: setMessagesのコールバックでreviewStyleを参照

```typescript
const handleReviewStyleChange = (style: 'review' | 'explain') => {
  setReviewStyle(style);

  setMessages((prev) => {
    // styleを直接参照（クロージャで捕捉）
    const newSystemPrompt: Message = {
      id: 'system-prompt',
      role: 'system',
      content: style === 'review' ? SYSTEM_PROMPT_REVIEW : SYSTEM_PROMPT_EXPLAIN,
    };

    return [newSystemPrompt, ...prev.slice(1)];
  });
};
```

### 候補2: useEffectでreviewStyle変更時にシステムプロンプトを更新

```typescript
useEffect(() => {
  setMessages((prev) => {
    if (prev.length === 0) return prev;

    const newSystemPrompt: Message = {
      id: 'system-prompt',
      role: 'system',
      content: reviewStyle === 'review' ? SYSTEM_PROMPT_REVIEW : SYSTEM_PROMPT_EXPLAIN,
    };

    return [newSystemPrompt, ...prev.slice(1)];
  });
}, [reviewStyle]);
```

### 候補3: handleSendMessage内でreviewStyleから動的にシステムプロンプトを取得

```typescript
const systemPromptContent = reviewStyle === 'review' ? SYSTEM_PROMPT_REVIEW : SYSTEM_PROMPT_EXPLAIN;

const messagesForAI = [
  {
    role: 'system' as const,
    content: systemPromptContent, // messages[0]ではなくreviewStyleから直接取得
  },
  // ...
];
```

## ファイル情報

- **修正ファイル**: `/Users/yuki-mac/claude-code/code-review-demo/frontend/components/features/review/CodeReviewClient.tsx`
- **修正行**: 244-291行目（handleReviewStyleChange）、306-469行目（handleSendMessage）
- **コード品質**: ✅ Biomeフォーマット適用済み、✅ TypeScriptエラーゼロ
