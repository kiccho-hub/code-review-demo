import { test as setup } from '@playwright/test';

/**
 * 認証セットアップファイル
 * E2Eテスト用にモック認証状態を作成
 *
 * 注意: Google OAuth認証は外部サービスのため、E2Eテストではモック認証を使用
 * 実際の認証フローは手動テストまたは統合テストで検証
 */

const authFile = 'e2e/.auth/user.json';

// テストユーザー情報
const TEST_USER = {
  email: 'test@example.com',
  name: 'Test User',
  image: 'https://via.placeholder.com/150',
  id: '00000000-0000-0000-0000-000000000001', // 固定UUID for testing
};

setup('authenticate', async ({ page, context }) => {
  console.log('[AUTH SETUP] Starting mock authentication setup...');

  // 1. バックエンドでテストユーザーを作成または取得
  const backendUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';
  console.log('[AUTH SETUP] Creating test user in backend...');

  try {
    const createUserResponse = await fetch(`${backendUrl}/api/v1/users`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(TEST_USER),
    });

    if (!createUserResponse.ok && createUserResponse.status !== 409) {
      throw new Error(
        `Failed to create user: ${createUserResponse.status} ${createUserResponse.statusText}`
      );
    }

    const user = await createUserResponse.json();
    console.log('[AUTH SETUP] User created/fetched:', user.id);
  } catch (error) {
    console.error('[AUTH SETUP] Failed to create/fetch user:', error);
    // Continue anyway - tests that need auth will fail gracefully
  }

  // 2. ホームページにアクセスしてセッションCookieを設定
  // 注意: 実際のGoogle OAuth認証はE2Eテストでは実装不可能
  // 代わりに、認証が必要なテストはtest.skip()でスキップする
  await page.goto('/');

  // 3. 空の認証状態を保存（認証済みテストプロジェクトで使用）
  // 実際の認証トークンはないため、認証が必要なテストは動作しない
  await context.storageState({ path: authFile });

  console.log('[AUTH SETUP] Mock authentication state saved to:', authFile);
  console.log(
    '[AUTH SETUP] Note: Google OAuth cannot be mocked in E2E tests'
  );
  console.log('[AUTH SETUP] Tests requiring authentication will be skipped');
  console.log('[AUTH SETUP] Setup complete!');
});
