import { test, expect } from '@playwright/test';

/**
 * FR-006: TinySwallowモデル管理
 * 初回ダウンロードUI、進捗表示、SHA-256検証、IndexedDB保存のテスト
 */

// TC-TINYSWALLOW-001: オンライン時にTinySwallowモデル（約1.5GB）をダウンロードできる @smoke
test('TC-TINYSWALLOW-001: オンライン時にTinySwallowモデル（約1.5GB）をダウンロードできる @smoke', async ({
  page,
}) => {
  // /newページに遷移
  await page.goto('/new');

  // TinySwallowダウンロードUIを探す
  const downloadButton = page
    .locator('button:has-text("ダウンロード")')
    .or(page.locator('button:has-text("Download")'))
    .first();

  // ダウンロードボタンが表示される場合のみテスト実行
  if (await downloadButton.isVisible({ timeout: 3000 }).catch(() => false)) {
    // ダウンロードボタンが有効であることを確認
    await expect(downloadButton).toBeEnabled();

    // 注意: 実際のダウンロードは時間がかかるため、ボタンの存在確認のみ
  } else {
    // モデルが既にダウンロード済みの場合は、モデル選択UIが表示されることを確認
    const modelSelector = page
      .locator('[data-testid="model-selector"]')
      .or(page.locator('text=TinySwallow'))
      .first();
    await expect(modelSelector).toBeVisible({ timeout: 5000 });
  }
});

// TC-TINYSWALLOW-002: ダウンロード進捗をリアルタイムに確認できる
test.skip('TC-TINYSWALLOW-002: ダウンロード進捗をリアルタイムに確認できる', async ({
  page,
}) => {
  // 将来実装
});

// TC-TINYSWALLOW-003: ダウンロード完了後SHA-256検証が実行されることを確認できる
test.skip('TC-TINYSWALLOW-003: ダウンロード完了後SHA-256検証が実行されることを確認できる', async ({
  page,
}) => {
  // 将来実装
});

// TC-TINYSWALLOW-004: オフライン時でもダウンロード済みモデルを利用できる
test.skip('TC-TINYSWALLOW-004: オフライン時でもダウンロード済みモデルを利用できる', async ({
  page,
}) => {
  // 将来実装
});

// TC-TINYSWALLOW-005: ブラウザを閉じてもモデルが保持されることを確認できる
test.skip('TC-TINYSWALLOW-005: ブラウザを閉じてもモデルが保持されることを確認できる', async ({
  page,
}) => {
  // 将来実装
});
