import { test, expect } from '@playwright/test';

/**
 * FR-010: 履歴管理機能
 * TC-HISTORY-001: ログインユーザーは、レビュー実行時に履歴が自動保存されることを確認できる @smoke
 */

// 認証状態を使用（chromium-authenticatedプロジェクト）
test.use({ storageState: 'e2e/.auth/user.json' });

test.skip('TC-HISTORY-001: ログインユーザーは、レビュー実行時に履歴が自動保存されることを確認できる @smoke', async ({
  page,
}) => {
  // This test requires Google OAuth authentication which cannot be properly mocked in E2E tests
  // Real authentication flows should be tested manually or with integration tests
  /**
   * テストフロー：
   * 1. /newページでGPT-4oモデルを選択
   * 2. SSEレスポンスをモック化（OpenAI APIはコールされない）
   * 3. コードを入力してレビュー実行
   * 4. モックレスポンスが表示される
   * 5. DB保存が実行される（実際のDB操作）
   * 6. 自動的に/history/[id]ページへ遷移
   * 7. 保存されたデータが表示されることを確認
   * 8. セッションをUIから削除（テストの独立性）
   */

  // SSEストリーミングレスポンスをモック化
  await page.route('**/api/v1/reviews/stream', async (route) => {
    const mockSseResponse = [
      'data: {"type":"content","content":"## 📋 分析概要\\n\\nシンプルな加算関数です。基本的な実装は問題ありませんが、型安全性の観点から改善の余地があります。"}',
      '',
      'data: {"type":"content","content":"\\n\\n## ❌ 問題点\\n\\n- 型定義がない（TypeScriptの場合）\\n- 引数の型チェックがない"}',
      '',
      'data: {"type":"code","code":"function add(a: number, b: number): number {\\n  return a + b;\\n}"}',
      '',
      'data: [DONE]',
      '',
    ].join('\n');

    await route.fulfill({
      status: 200,
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        Connection: 'keep-alive',
      },
      body: mockSseResponse,
    });
  });

  // 1. /newページに遷移
  await page.goto('/new', { waitUntil: 'networkidle' });

  // 2. GPT-4oモデルを選択
  // CustomSelectを使用しているため、ボタンをクリックしてドロップダウンを開く
  const modelSelectButton = page
    .locator('[role="button"]:has-text("TinySwallow")')
    .or(page.locator('[role="button"]:has-text("🐦")'))
    .first();

  await expect(modelSelectButton).toBeVisible({ timeout: 10000 });
  await modelSelectButton.click();

  // GPT-4oオプションを選択
  const gpt4oOption = page
    .locator('[role="option"]:has-text("GPT-4o")')
    .or(page.locator('[role="option"]:has-text("🤖")'))
    .first();

  await expect(gpt4oOption).toBeVisible({ timeout: 5000 });
  await gpt4oOption.click();

  // 3. Monaco Editorにコードを入力
  const editor = page.locator('.monaco-editor').first();
  await expect(editor).toBeVisible({ timeout: 30000 });

  const viewLines = page.locator('.monaco-editor .view-lines').first();
  await viewLines.click();

  const testCode = 'function add(a, b) {\n  return a + b;\n}';
  await page.keyboard.insertText(testCode);

  await page.waitForTimeout(500);

  // 4. レビューボタンをクリック
  const reviewButton = page
    .locator('button:has-text("レビュー")')
    .or(page.locator('button:has-text("Review")'))
    .or(page.locator('[data-testid="review-button"]'))
    .first();

  await expect(reviewButton).toBeEnabled({ timeout: 5000 });
  await reviewButton.click();

  // 5. モックレスポンスが表示されることを確認
  await expect(page.locator('text=/分析概要|問題点/').first()).toBeVisible({
    timeout: 10000,
  });

  // 6. DB保存完了Toastを待つ
  await expect(page.locator('text=/保存しました/')).toBeVisible({
    timeout: 10000,
  });

  // 7. 自動的に/history/[id]ページへ遷移するのを待つ
  await page.waitForURL(/\/history\/[a-f0-9-]+/, { timeout: 10000 });

  // 8. URLからsession_idを取得
  const currentUrl = page.url();
  const sessionId = currentUrl.split('/').pop();

  // 9. 履歴ページでデータが表示されることを確認
  await expect(page.locator('text=/add/')).toBeVisible({ timeout: 5000 });
  await expect(page.locator('text=/分析概要/')).toBeVisible({ timeout: 5000 });

  // 10. クリーンアップ: セッションをUIから削除
  await page.goto('/history', { waitUntil: 'networkidle' });

  const historyItem = page
    .locator(`[data-session-id="${sessionId}"]`)
    .or(page.locator('[data-testid="history-item"]').first());

  if (await historyItem.isVisible({ timeout: 5000 })) {
    const deleteButton = historyItem
      .locator('[data-testid="delete-button"]')
      .or(historyItem.locator('button:has-text("削除")'))
      .or(historyItem.locator('[aria-label="削除"]'))
      .first();

    if (await deleteButton.isVisible({ timeout: 2000 })) {
      await deleteButton.click();

      // 削除確認ダイアログがある場合は確認
      const confirmButton = page
        .locator('button:has-text("削除")')
        .or(page.locator('button:has-text("確認")'))
        .or(page.locator('button:has-text("OK")'));

      if (await confirmButton.isVisible({ timeout: 2000 })) {
        await confirmButton.click();
      }

      await page.waitForTimeout(1000);
    }
  }
});

// TC-HISTORY-002: ログインユーザーは、履歴一覧から過去のセッションを選択できる
test.skip('TC-HISTORY-002: ログインユーザーは、履歴一覧から過去のセッションを選択できる', async ({
  page,
}) => {
  // 将来実装
});

// TC-HISTORY-003: ログインユーザーは、選択したセッションを復元できる
test.skip('TC-HISTORY-003: ログインユーザーは、選択したセッションを復元できる', async ({
  page,
}) => {
  // 将来実装
});

// TC-HISTORY-004: ログインユーザーは、不要な履歴を削除できる
test.skip('TC-HISTORY-004: ログインユーザーは、不要な履歴を削除できる', async ({
  page,
}) => {
  // 将来実装
});

// TC-HISTORY-005: ログインユーザーは、オフライン時にキャッシュ済み履歴を読み取り専用で閲覧できる
test.skip('TC-HISTORY-005: ログインユーザーは、オフライン時にキャッシュ済み履歴を読み取り専用で閲覧できる', async ({
  page,
}) => {
  // 将来実装
});
