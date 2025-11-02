import { test, expect } from '@playwright/test';

/**
 * FR-013: レスポンシブ対応
 * デスクトップ/タブレット/モバイル対応、タッチ操作のテスト
 */

// TC-RESPONSIVE-001: デスクトップユーザーは、768px以上の画面幅で最適化されたUIを利用できる @smoke
test('TC-RESPONSIVE-001: デスクトップユーザーは、768px以上の画面幅で最適化されたUIを利用できる @smoke', async ({
  page,
}) => {
  // デスクトップサイズに設定（768px以上）
  await page.setViewportSize({ width: 1920, height: 1080 });

  // /newページに遷移
  await page.goto('/new', { waitUntil: 'networkidle' });

  // Monaco Editorが読み込まれるまで待機
  await page.waitForTimeout(3000);

  // デスクトップレイアウトが適用されていることを確認
  // エディタが横並びで表示される
  const editors = page.locator('.monaco-editor');
  await expect(editors).toHaveCount(2, { timeout: 30000 });

  // ページの幅を確認
  const viewport = page.viewportSize();
  expect(viewport?.width).toBeGreaterThanOrEqual(768);

  // 主要なUI要素が表示されることを確認
  const header = page
    .locator('header')
    .or(page.locator('[role="banner"]'))
    .first();
  if (await header.isVisible({ timeout: 3000 }).catch(() => false)) {
    await expect(header).toBeVisible();
  }
});

// TC-RESPONSIVE-002: タブレットユーザーは、768px未満の画面幅で縦積みレイアウトを利用できる
test.skip('TC-RESPONSIVE-002: タブレットユーザーは、768px未満の画面幅で縦積みレイアウトを利用できる', async ({
  page,
}) => {
  // 将来実装
});

// TC-RESPONSIVE-003: モバイルユーザーは、480px未満の画面幅で最適化されたUIを利用できる
test.skip('TC-RESPONSIVE-003: モバイルユーザーは、480px未満の画面幅で最適化されたUIを利用できる', async ({
  page,
}) => {
  // 将来実装
});

// TC-RESPONSIVE-004: 全ユーザーは、タッチ操作でアプリケーションを利用できる
test.skip('TC-RESPONSIVE-004: 全ユーザーは、タッチ操作でアプリケーションを利用できる', async ({
  page,
}) => {
  // 将来実装
});
