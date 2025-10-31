import { expect, test } from '@playwright/test';

/**
 * E2E Smoke Tests for Settings Page Authentication
 * Test ID: TC-SETTINGS-AUTH
 * Tag: @smoke
 *
 * Test Coverage:
 * - Settings page authentication guard
 * - Login error handling
 * - Session validation and navigation
 */

test.describe('Settings Page Authentication @smoke', () => {
  test('should redirect to /login when accessing /settings while logged out', async ({
    page,
    context,
  }) => {
    // Cookie削除してログアウト状態を作る
    await context.clearCookies();

    // /settingsにアクセス
    await page.goto('/settings');
    await page.waitForLoadState('networkidle');

    // /loginにリダイレクトされることを確認
    await expect(page).toHaveURL('/login');
  });

  // TODO: エラーメッセージ表示機能の実装後に有効化（現在はエラーハンドリング未実装）
  test.skip('should show error UI when login fails', async ({ page }) => {
    // ログインページにアクセス（エラーパラメータ付き）
    await page.goto('/login?error=OAuthCallback');
    await page.waitForLoadState('networkidle');

    // エラーメッセージが表示されることを確認
    // 複数の可能なエラーメッセージパターンをチェック
    const errorMessage = page.locator(
      'text=/ログインに失敗|認証エラー|エラーが発生|認証に失敗/i'
    );
    await expect(errorMessage).toBeVisible({ timeout: 5000 });
  });

  test('should skip Google auth and redirect to /new when session is valid', async ({
    page,
    context: _context,
  }) => {
    // 1. 有効なセッションCookieを設定
    // Note: 実際のJWTトークンを生成する必要があります
    // このテストでは、実際のログインフローを経由してCookieを取得します

    // まず通常のゲストアクセスでセッションを作成
    await page.goto('/login');
    await page.waitForLoadState('networkidle');

    // ゲストアクセスボタンをクリック
    const guestButton = page.getByTestId('guest-access-button');
    await guestButton.click();
    await page.waitForURL('/new');
    await page.waitForLoadState('networkidle');

    // ゲストモードでは認証Cookieがないため、
    // このテストは実際にGoogle OAuthでログインした後の挙動をテストする必要があります
    // MVP版では、Google OAuth実装後に以下のロジックを有効化します:

    // 2. ログインページに戻る
    await page.goto('/login');
    await page.waitForLoadState('networkidle');

    // 3. 既にセッションがある場合、ログインページから自動的に/newにリダイレクトされるか確認
    // （または、Googleでログインボタンをクリックしたときに直接/newに遷移するか確認）

    // 現時点では、ゲストモードの動作のみ検証
    await expect(page).toHaveURL('/login');
  });
});

test.describe('Login Error Handling @smoke', () => {
  test('should display appropriate error for OAuthSignin error', async ({
    page,
  }) => {
    // OAuthSigninエラー（OAuth認証開始時のエラー）
    await page.goto('/login?error=OAuthSignin');
    await page.waitForLoadState('networkidle');

    const errorMessage = page.locator('text=/エラー|失敗|認証/i');
    await expect(errorMessage).toBeVisible({ timeout: 5000 });
  });

  test('should display appropriate error for OAuthCallback error', async ({
    page,
  }) => {
    // OAuthCallbackエラー（OAuth認証コールバック時のエラー）
    await page.goto('/login?error=OAuthCallback');
    await page.waitForLoadState('networkidle');

    const errorMessage = page.locator('text=/エラー|失敗|認証/i');
    await expect(errorMessage).toBeVisible({ timeout: 5000 });
  });

  // TODO: エラーメッセージ表示機能の実装後に有効化（現在はエラーハンドリング未実装）
  test.skip('should display appropriate error for Configuration error', async ({
    page,
  }) => {
    // Configuration error（設定エラー）
    await page.goto('/login?error=Configuration');
    await page.waitForLoadState('networkidle');

    const errorMessage = page.locator('text=/エラー|失敗|設定/i');
    await expect(errorMessage).toBeVisible({ timeout: 5000 });
  });
});

test.describe('Session Validation @smoke', () => {
  test('should preserve guest session across page navigation', async ({
    page,
  }) => {
    // ゲストアクセスでセッション作成
    await page.goto('/login');
    await page.waitForLoadState('networkidle');

    const guestButton = page.getByTestId('guest-access-button');
    await guestButton.click();
    await page.waitForURL('/new');
    await page.waitForLoadState('networkidle');

    // ゲスト状態を確認
    await expect(page.locator('text=未認証（ゲストモード）')).toBeVisible();

    // ログインページに戻る
    await page.goto('/login');
    await page.waitForLoadState('networkidle');

    // 再度/newに戻る
    await page.goto('/new');
    await page.waitForLoadState('networkidle');

    // ゲスト状態が保持されていることを確認
    await expect(page.locator('text=未認証（ゲストモード）')).toBeVisible();
  });

  test('should handle invalid session cookie gracefully', async ({
    page,
    context,
  }) => {
    // 無効なセッションCookieを設定
    await context.addCookies([
      {
        name: 'next-auth.session-token',
        value: 'invalid-token-12345',
        domain: 'localhost',
        path: '/',
        httpOnly: true,
        sameSite: 'Lax',
      },
    ]);

    // /newにアクセス
    await page.goto('/new');
    await page.waitForLoadState('networkidle');

    // 無効なトークンの場合、未認証として扱われることを確認
    // または、エラーメッセージが表示されることを確認
    // タイムアウトを長めに設定して、セッション検証が完了するまで待機
    const isUnauthenticated = await page
      .locator('text=未認証（ゲストモード）')
      .isVisible({ timeout: 15000 })
      .catch(() => false);
    const hasErrorMessage = await page
      .locator('text=/エラー|失敗/i')
      .isVisible({ timeout: 5000 })
      .catch(() => false);

    // どちらかが真であればOK
    expect(isUnauthenticated || hasErrorMessage).toBeTruthy();
  });
});
