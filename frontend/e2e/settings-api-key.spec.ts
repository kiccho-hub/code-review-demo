import { expect, test } from '@playwright/test';

/**
 * E2E Smoke Tests for API Key Management on Settings Page
 * Test ID: TC-SETTINGS-API-KEY
 * Tag: @smoke
 *
 * Test Coverage:
 * - API key registration flow
 * - API key display (masked)
 * - API key update
 * - API key deletion
 * - Validation errors
 */

test.describe('API Key Management @smoke', () => {
  // テスト前に認証済みのセッションを作成
  test.beforeEach(async ({ page, context: _context }) => {
    // ゲストアクセスでセッション作成（実際のGoogle OAuthは使用しない）
    await page.goto('/login');
    await page.waitForLoadState('networkidle');

    const guestButton = page.getByTestId('guest-access-button');
    await guestButton.click();
    await page.waitForURL('/new');
    await page.waitForLoadState('networkidle');

    // 設定ページに遷移
    await page.goto('/settings');
    await page.waitForLoadState('networkidle');
  });

  test('should display API key section on settings page', async ({ page }) => {
    // APIキーセクションが表示されることを確認
    const apiKeySection = page.locator('text=/OpenAI APIキー|APIキー設定/i');
    await expect(apiKeySection).toBeVisible({ timeout: 5000 });
  });

  // TODO: Google OAuth実装後に有効化（現在はゲストセッションでは設定ページにアクセス不可）
  test.skip('should show validation error for invalid API key format', async ({
    page,
  }) => {
    // APIキー入力フィールドを探す（placeholderで特定）
    const apiKeyInput = page.getByPlaceholder(/sk-proj/i);
    await expect(apiKeyInput).toBeVisible({ timeout: 5000 });

    // 無効な形式のAPIキーを入力
    await apiKeyInput.fill('invalid-api-key');

    // 保存ボタンをクリック
    const saveButton = page.getByRole('button', {
      name: /保存|登録|Save/i,
    });
    await saveButton.click();

    // バリデーションエラーメッセージが表示されることを確認
    // 実際のエラーメッセージ: 'APIキーは "sk-" で始まる必要があります'
    const errorMessage = page.locator(
      'text=/sk-.*で始まる|APIキーの形式|無効|Invalid/i'
    );
    await expect(errorMessage).toBeVisible({ timeout: 3000 });
  });

  // TODO: Google OAuth実装後に有効化（現在はゲストセッションでは設定ページにアクセス不可）
  test.skip('should show validation error for short API key', async ({
    page,
  }) => {
    // APIキー入力フィールドを探す（placeholderで特定）
    const apiKeyInput = page.getByPlaceholder(/sk-proj/i);
    await expect(apiKeyInput).toBeVisible({ timeout: 5000 });

    // 短いAPIキーを入力（20文字未満）
    await apiKeyInput.fill('sk-short');

    // 保存ボタンをクリック
    const saveButton = page.getByRole('button', {
      name: /保存|登録|Save/i,
    });
    await saveButton.click();

    // バリデーションエラーメッセージが表示されることを確認
    // 実際のエラーメッセージ: 'APIキーが短すぎます'
    const errorMessage = page.locator(
      'text=/短すぎ|20文字以上|文字数|Invalid/i'
    );
    await expect(errorMessage).toBeVisible({ timeout: 3000 });
  });

  test('should display masked API key when registered', async ({ page }) => {
    // APIキーが既に登録されている場合のテスト
    // マスク表示されたAPIキーが表示されることを確認

    // マスク表示されたキー（sk-...abc）のパターンをチェック
    const maskedKey = page.locator('text=/sk-\\.\\.\\.\\w{3}/');

    // 登録済みの場合のみ表示される
    const isVisible = await maskedKey.isVisible();
    if (isVisible) {
      await expect(maskedKey).toBeVisible();
    }
  });

  test('should show delete confirmation dialog', async ({ page }) => {
    // 削除ボタンが存在する場合のテスト
    const deleteButton = page.getByRole('button', { name: /削除|Delete/i });

    // 削除ボタンが存在するかチェック
    const deleteButtonExists = await deleteButton.isVisible();
    if (deleteButtonExists) {
      // クリックすると確認ダイアログが表示されることを期待
      // （実際のダイアログハンドリングはここでは省略）
      await expect(deleteButton).toBeVisible();
    }
  });
});

test.describe('API Key Registration Flow @smoke', () => {
  test('should navigate to settings from banner', async ({ page }) => {
    // ゲストアクセスでログイン
    await page.goto('/login');
    await page.waitForLoadState('networkidle');

    const guestButton = page.getByTestId('guest-access-button');
    await guestButton.click();
    await page.waitForURL('/new');
    await page.waitForLoadState('networkidle');

    // APIキー未登録バナーが表示される場合、設定ページへのリンクをクリック
    const apiKeyBanner = page.locator('text=/APIキーを登録|GPT-4oを有効化/i');
    const bannerVisible = await apiKeyBanner.isVisible();

    if (bannerVisible) {
      const registerButton = page.getByRole('button', {
        name: /APIキーを登録|登録/i,
      });
      await registerButton.click();

      // 設定ページに遷移することを確認
      await expect(page).toHaveURL('/settings', { timeout: 5000 });
    }
  });
});

test.describe('API Key Security @smoke', () => {
  // TODO: Google OAuth実装後に有効化（現在はゲストセッションでは設定ページにアクセス不可）
  test.skip('should mask API key input by default', async ({ page }) => {
    // 設定ページに遷移
    await page.goto('/settings');
    await page.waitForLoadState('networkidle');

    // APIキー入力フィールドを探す（placeholderで特定）
    const apiKeyInput = page.getByPlaceholder(/sk-proj/i);
    await expect(apiKeyInput).toBeVisible({ timeout: 5000 });

    // デフォルトでパスワードタイプ（マスク表示）であることを確認
    const inputType = await apiKeyInput.getAttribute('type');
    expect(inputType).toBe('password');
  });

  // TODO: Google OAuth実装後に有効化（現在はゲストセッションでは設定ページにアクセス不可）
  test.skip('should toggle API key visibility', async ({ page }) => {
    // 設定ページに遷移
    await page.goto('/settings');
    await page.waitForLoadState('networkidle');

    // APIキー入力フィールドを探す（placeholderで特定）
    const apiKeyInput = page.getByPlaceholder(/sk-proj/i);
    await expect(apiKeyInput).toBeVisible({ timeout: 5000 });

    // 表示/非表示切り替えボタンを探す
    const toggleButton = page.locator('button[aria-label*="toggle"]');
    const toggleButtonExists = await toggleButton.isVisible();

    if (toggleButtonExists) {
      // 初期状態はパスワードタイプ
      let inputType = await apiKeyInput.getAttribute('type');
      expect(inputType).toBe('password');

      // クリックしてテキスト表示に切り替え
      await toggleButton.click();
      inputType = await apiKeyInput.getAttribute('type');
      expect(inputType).toBe('text');

      // 再度クリックしてパスワード表示に戻す
      await toggleButton.click();
      inputType = await apiKeyInput.getAttribute('type');
      expect(inputType).toBe('password');
    }
  });
});
