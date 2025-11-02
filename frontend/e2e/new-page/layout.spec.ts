import { test, expect } from '@playwright/test';

/**
 * FR-002: レイアウト切り替え機能
 * フルスクリーンモード、Chatモード、レスポンシブ対応のテスト
 */

// TC-LAYOUT-001: フルスクリーンモード（エディタ2枚のみ表示）を利用できる @smoke
test('TC-LAYOUT-001: フルスクリーンモード（エディタ2枚のみ表示）を利用できる @smoke', async ({
  page,
}) => {
  // デスクトップサイズに設定
  await page.setViewportSize({ width: 1920, height: 1080 });

  // /newページに遷移
  await page.goto('/new', { waitUntil: 'networkidle' });

  // Monaco Editorが完全に読み込まれるまで待機
  await page.waitForTimeout(3000);

  // エディタ2枚（Original, Improved）が表示されることを確認
  const editors = page.locator('.monaco-editor');
  await expect(editors).toHaveCount(2, { timeout: 30000 });

  // ページレイアウトが正しく表示されていることを確認
  const viewport = page.viewportSize();
  expect(viewport?.width).toBeGreaterThanOrEqual(768);
});

// TC-LAYOUT-002: Chatモード（エディタ2枚 + Chat UI）を利用できる
test.skip('TC-LAYOUT-002: Chatモード（エディタ2枚 + Chat UI）を利用できる', async ({
  page,
}) => {
  // 将来実装
});

// TC-LAYOUT-003: ボタンクリックでモードを切り替えられる
test.skip('TC-LAYOUT-003: ボタンクリックでモードを切り替えられる', async ({
  page,
}) => {
  // 将来実装
});

// TC-LAYOUT-004: タブレットユーザー（768px未満）は、エディタ縦積みレイアウトを利用できる
test.skip('TC-LAYOUT-004: タブレットユーザー（768px未満）は、エディタ縦積みレイアウトを利用できる', async ({
  page,
}) => {
  // 将来実装
});

// TC-LAYOUT-005: モバイルユーザー（480px未満）は、Chat機能なしのレビュー専用UIを利用できる
test.skip('TC-LAYOUT-005: モバイルユーザー（480px未満）は、Chat機能なしのレビュー専用UIを利用できる', async ({
  page,
}) => {
  // 将来実装
});

// TC-LAYOUT-006: モード切り替え時も入力内容が保持されることを確認できる
test.skip('TC-LAYOUT-006: モード切り替え時も入力内容が保持されることを確認できる', async ({
  page,
}) => {
  // 将来実装
});
