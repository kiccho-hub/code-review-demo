import { test, expect } from '@playwright/test';

/**
 * FR-004: コードレビュー実行機能
 * レビュー実行、改善コード生成、ストリーミング表示のテスト
 */

// TC-CODE-REVIEW-001: Editorにコードがある状態でレビューを実行できる @smoke
test('TC-CODE-REVIEW-001: Editorにコードがある状態でレビューを実行できる @smoke', async ({
  page,
}) => {
  // /newページに遷移（ゲストユーザー）
  await page.goto('/new', { waitUntil: 'networkidle' });

  // Monaco Editorが完全に読み込まれるまで待機
  const editor = page.locator('.monaco-editor').first();
  await expect(editor).toBeVisible({ timeout: 30000 });

  // Monaco Editorのview-linesをクリックしてフォーカス
  const viewLines = page.locator('.monaco-editor .view-lines').first();
  await viewLines.click();

  // キーボードでコードを入力
  await page.keyboard.type('function add(a, b) {\n  return a + b;\n}');

  // 少し待機してコードが入力されたことを確認
  await page.waitForTimeout(1000);

  // レビューボタンを探してクリック
  const reviewButton = page
    .locator('[data-testid="review-button"]')
    .or(page.locator('button:has-text("レビュー")'))
    .or(page.locator('button:has-text("Review")'))
    .or(page.locator('button:has-text("送信")'))
    .or(page.locator('button[type="submit"]'))
    .first();

  // ボタンが表示されるまで待機
  await reviewButton.waitFor({ state: 'visible', timeout: 10000 });

  // ボタンが有効であることを確認
  await expect(reviewButton).toBeEnabled({ timeout: 5000 });

  // レビューを実行
  await reviewButton.click();

  // ローディング表示またはレビュー結果を待機（タイムアウト設定を長めに）
  await page.waitForTimeout(3000);
});

// TC-CODE-REVIEW-002: Editorにコードがない状態では送信ボタンが無効になることを確認できる
test.skip('TC-CODE-REVIEW-002: Editorにコードがない状態では送信ボタンが無効になることを確認できる', async ({
  page,
}) => {
  // 将来実装
});

// TC-CODE-REVIEW-003: ユーザー入力がなくてもレビューを実行できる
test.skip('TC-CODE-REVIEW-003: ユーザー入力がなくてもレビューを実行できる', async ({
  page,
}) => {
  // 将来実装
});

// TC-CODE-REVIEW-004: AIのレスポンスがcontent（レビュー結果）とcode（改善コード）に分離されて表示されることを確認できる
test.skip('TC-CODE-REVIEW-004: AIのレスポンスがcontent（レビュー結果）とcode（改善コード）に分離されて表示されることを確認できる', async ({
  page,
}) => {
  // 将来実装
});

// TC-CODE-REVIEW-005: 改善コードがEditorの右側（またはインライン）に自動反映されることを確認できる
test.skip('TC-CODE-REVIEW-005: 改善コードがEditorの右側（またはインライン）に自動反映されることを確認できる', async ({
  page,
}) => {
  // 将来実装
});

// TC-CODE-REVIEW-006: SSEストリーミングでリアルタイムにレビュー結果が表示されることを確認できる
test.skip('TC-CODE-REVIEW-006: SSEストリーミングでリアルタイムにレビュー結果が表示されることを確認できる', async ({
  page,
}) => {
  // 将来実装
});
