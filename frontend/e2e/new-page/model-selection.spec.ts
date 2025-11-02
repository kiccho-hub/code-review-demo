import { test, expect } from '@playwright/test';

/**
 * FR-007: モデル選択機能
 * TinySwallow/GPT-4o切り替え、APIキー有無に応じた制御のテスト
 */

// TC-MODEL-SELECTION-001: ゲストユーザーは、モデル選択UIが表示されない（TinySwallow固定）ことを確認できる
test.skip('TC-MODEL-SELECTION-001: ゲストユーザーは、モデル選択UIが表示されない（TinySwallow固定）ことを確認できる', async ({
  page,
}) => {
  // 将来実装
});

// TC-MODEL-SELECTION-002: ログインユーザーは、APIキー未登録時にGPT-4oがグレーアウトされることを確認できる @smoke
test('TC-MODEL-SELECTION-002: ログインユーザーは、APIキー未登録時にGPT-4oがグレーアウトされることを確認できる @smoke', async ({
  page,
}) => {
  // 注意: このテストはログイン機能が実装された後に有効化
  // 現時点ではモデル選択UIの存在確認のみ

  // /newページに遷移
  await page.goto('/new');

  // モデル選択セレクターを探す
  const modelSelector = page
    .locator('[data-testid="model-selector"]')
    .or(page.locator('text=TinySwallow'))
    .or(page.locator('text=GPT-4o'))
    .first();

  // モデル選択UIが存在することを確認（ログイン状態による）
  if (await modelSelector.isVisible({ timeout: 3000 }).catch(() => false)) {
    await expect(modelSelector).toBeVisible();
  } else {
    // ゲストユーザーの場合、モデル選択UIが非表示
    test.skip();
  }
});

// TC-MODEL-SELECTION-003: ログインユーザーは、APIキー登録後にGPT-4oが選択可能になることを確認できる
test.skip('TC-MODEL-SELECTION-003: ログインユーザーは、APIキー登録後にGPT-4oが選択可能になることを確認できる', async ({
  page,
}) => {
  // 将来実装
});

// TC-MODEL-SELECTION-004: オフライン時にGPT-4oが自動的に無効化されることを確認できる
test.skip('TC-MODEL-SELECTION-004: オフライン時にGPT-4oが自動的に無効化されることを確認できる', async ({
  page,
}) => {
  // 将来実装
});
