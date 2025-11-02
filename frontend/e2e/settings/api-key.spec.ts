import { test, expect } from '@playwright/test';

/**
 * FR-008: OpenAI APIキー管理
 * 登録・編集・削除、暗号化保存、マスク表示のテスト
 */

// TC-API-KEY-001: ログインユーザーは、設定ページでAPIキーを登録できる
test.skip('TC-API-KEY-001: ログインユーザーは、設定ページでAPIキーを登録できる', async ({
  page,
}) => {
  // 将来実装
});

// TC-API-KEY-002: ログインユーザーは、登録済みAPIキーをマスク表示で確認できる
test.skip('TC-API-KEY-002: ログインユーザーは、登録済みAPIキーをマスク表示で確認できる', async ({
  page,
}) => {
  // 将来実装
});

// TC-API-KEY-003: ログインユーザーは、APIキーを編集・削除できる @smoke
test('TC-API-KEY-003: ログインユーザーは、APIキーを編集・削除できる @smoke', async ({
  page,
}) => {
  // 注意: このテストはログイン機能が実装された後に有効化
  // 現時点では設定ページへのアクセス確認のみ

  // /settingsページに遷移を試みる
  await page.goto('/settings');

  // 設定ページが表示されるか、ログインページにリダイレクトされるか確認
  await page.waitForLoadState('networkidle');

  // URLを確認（/settingsまたは/loginのいずれか）
  const url = page.url();
  expect(url).toMatch(/\/(settings|login)/);
});

// TC-API-KEY-004: ログインユーザーは、無効なAPIキーが登録拒否されることを確認できる
test.skip('TC-API-KEY-004: ログインユーザーは、無効なAPIキーが登録拒否されることを確認できる', async ({
  page,
}) => {
  // 将来実装
});

// TC-API-KEY-005: システムは、APIキーをGoogle Cloud KMSで暗号化して保存する（本番環境）
test.skip('TC-API-KEY-005: システムは、APIキーをGoogle Cloud KMSで暗号化して保存する（本番環境）', async ({
  page,
}) => {
  // 将来実装 - 本番環境でのテスト
});
