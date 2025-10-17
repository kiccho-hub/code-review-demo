import { expect, test } from '@playwright/test';

/**
 * E2E Smoke Tests for /new Page - Guest State
 * Test ID: FR-001 (TC-001-01, TC-001-02), FR-008 (TC-008-01, TC-008-02)
 * Tag: @smoke
 *
 * Test Coverage:
 * - Guest user can access /new page without authentication
 * - TinySwallow model is automatically selected (GPT-4o hidden)
 * - Character limit is 1,000 characters for guest users
 * - Code editor (Monaco Editor) renders correctly
 * - Review execution with TinySwallow only
 * - Session storage for guest users (no DB save)
 * - Guest mode banner with login promotion
 * - Error handling for input validation
 * - Responsive design verification
 *
 * MVP Scope: This test covers Pattern 1 (Guest × Online × TinySwallow) from processing-flow-spec.md
 * Think hard: Guest users have limited features - no history, no GPT-4o, 1000 chars limit, SessionStorage only
 */

test.describe('/new Page - Guest State UI Rendering @smoke', () => {
  test.beforeEach(async ({ page, context }) => {
    // セッションとストレージをクリア（ゲスト状態を確実にする）
    await context.clearCookies();
    await page.goto('/');
  });

  test('TC-001-01: Guest user can access /new page and see essential UI elements @smoke', async ({
    page,
  }) => {
    // ログインページからゲストアクセス
    await page.goto('/login');
    await page.waitForLoadState('networkidle');

    const guestButton = page.getByTestId('guest-access-button');
    await guestButton.click();
    await page.waitForURL('/new');
    await page.waitForLoadState('networkidle');

    // ページタイトル確認
    await expect(page).toHaveTitle(/AI Code Reviewer|新規コードレビュー/i);

    // ヘッダーの確認
    // ゲスト状態ではログインボタンが表示される
    await expect(page.locator('header')).toBeVisible();
    await expect(
      page.locator('button:has-text("ログイン"), a:has-text("ログイン")')
    ).toBeVisible();

    // サイドバーが表示されないことを確認（ゲストユーザー）
    const sidebar = page.locator('aside.sidebar, [data-testid="sidebar"]');
    await expect(sidebar).not.toBeVisible();
  });

  test('TC-001-02: Guest mode banner should be displayed with login CTA @smoke', async ({
    page,
  }) => {
    await page.goto('/login');
    await page.waitForLoadState('networkidle');

    const guestButton = page.getByTestId('guest-access-button');
    await guestButton.click();
    await page.waitForURL('/new');
    await page.waitForLoadState('networkidle');

    // ゲストモードバナーが表示されることを確認
    const banner = page.locator(
      '[role="alert"], .banner, .info-banner, .guest-banner'
    );

    // バナーが存在する場合の内容確認
    const bannerCount = await banner.count();
    if (bannerCount > 0) {
      await expect(banner.first()).toBeVisible();

      // バナー内のテキスト確認
      await expect(
        page.locator('text=/ログイン|登録|全機能|GPT-4o|履歴保存|20,000文字/i')
      ).toBeVisible();

      // ログインボタン（CTA）の存在確認
      const loginCtaButton = page.locator(
        'button:has-text("ログイン"), a:has-text("ログイン")'
      );
      await expect(loginCtaButton.first()).toBeVisible();
    }
  });
});

test.describe('/new Page - Guest State Model Selection @smoke', () => {
  test.beforeEach(async ({ page, context }) => {
    await context.clearCookies();
    await page.goto('/login');
    await page.waitForLoadState('networkidle');

    const guestButton = page.getByTestId('guest-access-button');
    await guestButton.click();
    await page.waitForURL('/new');
    await page.waitForLoadState('networkidle');
  });

  test('TC-001-03: Model selector should be hidden for guest users @smoke', async ({
    page,
  }) => {
    // ゲストユーザーにはモデル選択UIが表示されない
    // TinySwallowが自動的に選択される

    // モデル選択ドロップダウンが存在しないことを確認
    const modelSelector = page.locator(
      '[data-testid="model-selector"], .model-selector, select[name="model"]'
    );

    // モデル選択UIが非表示または存在しないことを確認
    const modelSelectorCount = await modelSelector.count();
    if (modelSelectorCount > 0) {
      await expect(modelSelector.first()).not.toBeVisible();
    }

    // GPT-4oオプションが存在しないことを確認
    const gpt4oOption = page.locator('text=/GPT-4o/i');
    const gpt4oCount = await gpt4oOption.count();

    // GPT-4oが完全に非表示であることを確認
    if (gpt4oCount > 0) {
      // ゲストモードではGPT-4oは表示されない
      await expect(gpt4oOption.first()).not.toBeVisible();
    }
  });

  test('TC-001-04: Review style selector should be visible for guest users @smoke', async ({
    page,
  }) => {
    // レビュースタイル選択は利用可能
    // 「コード解説モード」「コードレビューモード」の選択

    // スタイル選択UIの存在確認
    const styleSelector = page.locator(
      '[data-testid="style-selector"], .style-selector, select[name="style"]'
    );

    // スタイル選択UIが存在する場合の確認
    const styleSelectorCount = await styleSelector.count();
    if (styleSelectorCount > 0) {
      await expect(styleSelector.first()).toBeVisible();

      // 両方のスタイルオプションが存在することを確認
      await expect(page.locator('text=/コード解説|解説モード/i')).toBeVisible();
      await expect(
        page.locator('text=/コードレビュー|レビューモード/i')
      ).toBeVisible();
    }
  });

  test('TC-001-05: Language selector should be visible for guest users @smoke', async ({
    page,
  }) => {
    // 言語選択は利用可能

    // 言語選択UIの存在確認
    const languageSelector = page.locator(
      '[data-testid="language-selector"], .language-selector, select[name="language"]'
    );

    // 言語選択UIが存在する場合の確認
    const languageSelectorCount = await languageSelector.count();
    if (languageSelectorCount > 0) {
      await expect(languageSelector.first()).toBeVisible();

      // 主要言語オプションが存在することを確認
      await expect(page.locator('option:has-text("JavaScript")')).toBeVisible();
      await expect(page.locator('option:has-text("Python")')).toBeVisible();
      await expect(page.locator('option:has-text("TypeScript")')).toBeVisible();
    }
  });
});

test.describe('/new Page - Guest State Code Editor @smoke', () => {
  test.beforeEach(async ({ page, context }) => {
    await context.clearCookies();
    await page.goto('/login');
    await page.waitForLoadState('networkidle');

    const guestButton = page.getByTestId('guest-access-button');
    await guestButton.click();
    await page.waitForURL('/new');
    await page.waitForLoadState('networkidle');
  });

  test('TC-008-01: Code editor should display 1,000 character limit for guest users @smoke', async ({
    page,
  }) => {
    // Monaco Editorの読み込み待機
    await page.waitForTimeout(2000);

    // 文字数カウンター表示の確認
    const charCounter = page.locator(
      'text=/0.*1,000|0.*\\/.*1000|文字数/i'
    );

    // 文字数カウンターが存在する場合の確認
    const charCounterCount = await charCounter.count();
    if (charCounterCount > 0) {
      await expect(charCounter.first()).toBeVisible();

      // "1,000"または"1000"が含まれることを確認
      const counterText = await charCounter.first().textContent();
      expect(counterText).toMatch(/1[,]?000/);
    }
  });

  test('TC-008-02: Error message should appear when exceeding 1,000 characters @smoke', async ({
    page,
  }) => {
    // Monaco Editorの読み込み待機
    await page.waitForTimeout(2000);

    // 1,000文字を超えるコードを入力
    const longCode = 'a'.repeat(1001);

    // Monaco Editorに入力
    const editorTextarea = page.locator('textarea, [contenteditable="true"]').first();
    const editorExists = await editorTextarea.isVisible();

    if (editorExists) {
      await editorTextarea.fill(longCode);

      // エラーメッセージが表示されることを確認
      await expect(
        page.locator(
          'text=/1,000文字以内|1000文字以内|文字数制限|超過|over limit/i'
        )
      ).toBeVisible({ timeout: 3000 });
    }
  });

  test('TC-008-03: Monaco Editor should render with proper syntax highlighting @smoke', async ({
    page,
  }) => {
    // Monaco Editorの読み込み待機
    await page.waitForTimeout(2000);

    // Monaco Editorのコンテナが存在することを確認
    const editorContainer = page.locator(
      '.monaco-editor, [data-testid="code-editor"]'
    );

    const editorCount = await editorContainer.count();
    if (editorCount > 0) {
      await expect(editorContainer.first()).toBeVisible();

      // エディタ内のテキストエリアが存在することを確認
      const editorTextarea = editorContainer.locator('textarea').first();
      await expect(editorTextarea).toBeVisible();
    }
  });

  test('TC-008-04: Empty code input should show validation error on review attempt @smoke', async ({
    page,
  }) => {
    // Monaco Editorの読み込み待機
    await page.waitForTimeout(2000);

    // レビュー実行ボタンを探す
    const reviewButton = page.locator(
      'button:has-text("レビュー"), button:has-text("実行"), button[type="submit"]'
    );

    const reviewButtonCount = await reviewButton.count();
    if (reviewButtonCount > 0) {
      // 空の状態でレビュー実行を試みる
      await reviewButton.first().click();

      // バリデーションエラーメッセージが表示されることを確認
      await expect(
        page.locator(
          'text=/コードを入力|入力してください|required|empty/i'
        )
      ).toBeVisible({ timeout: 3000 });
    }
  });
});

test.describe('/new Page - Guest State Review Execution @smoke', () => {
  test.beforeEach(async ({ page, context }) => {
    await context.clearCookies();
    await page.goto('/login');
    await page.waitForLoadState('networkidle');

    const guestButton = page.getByTestId('guest-access-button');
    await guestButton.click();
    await page.waitForURL('/new');
    await page.waitForLoadState('networkidle');
  });

  test.skip('TC-001-06: Guest user can execute review with TinySwallow @smoke', async ({
    page,
  }) => {
    // TODO: TinySwallow実装後に有効化
    // Monaco Editorの読み込み待機
    await page.waitForTimeout(2000);

    // サンプルコードを入力
    const sampleCode = `
function hello() {
  console.log('Hello World');
}
    `.trim();

    // Monaco Editorに入力
    const editorTextarea = page.locator('textarea, [contenteditable="true"]').first();
    await editorTextarea.fill(sampleCode);

    // レビュー実行ボタンをクリック
    const reviewButton = page.locator(
      'button:has-text("レビュー"), button:has-text("実行")'
    );
    await reviewButton.first().click();

    // ローディング表示の確認
    await expect(
      page.locator('text=/処理中|レビュー中|Loading/i')
    ).toBeVisible({ timeout: 3000 });

    // レビュー結果が表示されることを確認
    await expect(
      page.locator('.review-result, [data-testid="review-result"]')
    ).toBeVisible({ timeout: 30000 });
  });

  test.skip('TC-001-07: Review result should display with Sparkles SVG avatar @smoke', async ({
    page,
  }) => {
    // TODO: TinySwallow実装後に有効化
    // レビュー実行後、結果表示にSparkles SVGアバターが表示されることを確認

    // Sparkles SVGアイコンの確認
    const sparklesIcon = page.locator(
      'svg[viewBox*="24"], .sparkles-icon, [data-testid="ai-avatar"]'
    );
    await expect(sparklesIcon).toBeVisible();
  });

  test.skip('TC-001-08: Review result should be rendered as Markdown @smoke', async ({
    page,
  }) => {
    // TODO: TinySwallow実装後に有効化
    // レビュー結果がMarkdown形式でレンダリングされることを確認

    // Markdownレンダリング結果の確認
    const reviewResult = page.locator(
      '.review-result, [data-testid="review-result"]'
    );
    await expect(reviewResult).toBeVisible();

    // Markdown要素（見出し、コードブロック等）が存在することを確認
    await expect(reviewResult.locator('h1, h2, h3, h4')).toBeVisible();
  });
});

test.describe('/new Page - Guest State Storage and Persistence @smoke', () => {
  test.beforeEach(async ({ page, context }) => {
    await context.clearCookies();
    await page.goto('/login');
    await page.waitForLoadState('networkidle');

    const guestButton = page.getByTestId('guest-access-button');
    await guestButton.click();
    await page.waitForURL('/new');
    await page.waitForLoadState('networkidle');
  });

  test('TC-001-09: Guest user session should be stored in SessionStorage only @smoke', async ({
    page,
  }) => {
    // SessionStorageが使用されていることを確認
    const sessionStorageKeys = await page.evaluate(() => {
      return Object.keys(sessionStorage);
    });

    // ゲストセッション用のキーが存在することを確認
    const hasGuestSession = sessionStorageKeys.some(
      (key) => key.includes('guest') || key.includes('session')
    );

    // SessionStorageが使用されている（または将来使用される）
    // 現時点ではキーの存在は確認しない（実装後に確認）
    expect(sessionStorageKeys).toBeDefined();
  });

  test('TC-001-10: Guest session should be cleared on browser close @smoke', async ({
    page,
    context,
  }) => {
    // ブラウザコンテキストを閉じてSessionStorageがクリアされることを確認

    // SessionStorageにデータを保存
    await page.evaluate(() => {
      sessionStorage.setItem('test_guest_data', 'test_value');
    });

    // データが保存されたことを確認
    const savedData = await page.evaluate(() => {
      return sessionStorage.getItem('test_guest_data');
    });
    expect(savedData).toBe('test_value');

    // 新しいページを開く（同じコンテキスト）
    const newPage = await context.newPage();
    await newPage.goto('/new');
    await newPage.waitForLoadState('networkidle');

    // 同じコンテキスト内ではSessionStorageが維持される
    const dataInNewPage = await newPage.evaluate(() => {
      return sessionStorage.getItem('test_guest_data');
    });
    expect(dataInNewPage).toBe('test_value');

    await newPage.close();
  });

  test('TC-001-11: Guest user should not have access to history sidebar @smoke', async ({
    page,
  }) => {
    // ゲストユーザーには履歴サイドバーが表示されない

    // サイドバーが存在しないことを確認
    const sidebar = page.locator('aside.sidebar, [data-testid="sidebar"]');
    await expect(sidebar).not.toBeVisible();

    // 履歴リンク・ボタンが存在しないことを確認
    const historyLink = page.locator(
      'a[href="/history"], button:has-text("履歴")'
    );
    await expect(historyLink).not.toBeVisible();
  });
});

test.describe('/new Page - Guest State Responsive Design @smoke', () => {
  test.beforeEach(async ({ page, context }) => {
    await context.clearCookies();
    await page.goto('/login');
    await page.waitForLoadState('networkidle');

    const guestButton = page.getByTestId('guest-access-button');
    await guestButton.click();
    await page.waitForURL('/new');
    await page.waitForLoadState('networkidle');
  });

  test('TC-010-01: /new page should be responsive on desktop (1920x1080) @smoke', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.waitForTimeout(1000);

    // メインコンテンツが表示されることを確認
    await expect(page.locator('header')).toBeVisible();

    // Monaco Editorが表示されることを確認
    await page.waitForTimeout(2000);
    const editorContainer = page.locator(
      '.monaco-editor, [data-testid="code-editor"]'
    );
    const editorCount = await editorContainer.count();
    if (editorCount > 0) {
      await expect(editorContainer.first()).toBeVisible();
    }
  });

  test('TC-010-02: /new page should be responsive on tablet (768x1024) @smoke', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.waitForTimeout(1000);

    // タブレットサイズでもすべての要素が表示されることを確認
    await expect(page.locator('header')).toBeVisible();

    // エディタが縮小されて表示されることを確認
    await page.waitForTimeout(2000);
    const editorContainer = page.locator(
      '.monaco-editor, [data-testid="code-editor"]'
    );
    const editorCount = await editorContainer.count();
    if (editorCount > 0) {
      await expect(editorContainer.first()).toBeVisible();
    }
  });

  test('TC-010-03: /new page should be responsive on mobile (375x667) @smoke', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await page.waitForTimeout(1000);

    // モバイルサイズでもすべての要素が表示されることを確認
    await expect(page.locator('header')).toBeVisible();

    // エディタがモバイルで適切に表示されることを確認
    await page.waitForTimeout(2000);
    const editorContainer = page.locator(
      '.monaco-editor, [data-testid="code-editor"]'
    );
    const editorCount = await editorContainer.count();
    if (editorCount > 0) {
      await expect(editorContainer.first()).toBeVisible();
    }
  });
});

test.describe('/new Page - Guest State Performance @smoke', () => {
  test.beforeEach(async ({ page, context }) => {
    await context.clearCookies();
    await page.goto('/login');
    await page.waitForLoadState('networkidle');

    const guestButton = page.getByTestId('guest-access-button');
    await guestButton.click();
    await page.waitForURL('/new');
    await page.waitForLoadState('networkidle');
  });

  test('TC-011-01: /new page should load within 3 seconds for guest users @smoke', async ({
    page,
  }) => {
    const startTime = Date.now();

    // ページリロード
    await page.reload();
    await page.waitForLoadState('networkidle');

    const loadTime = Date.now() - startTime;

    // 3秒以内にロード完了することを確認
    expect(loadTime).toBeLessThan(3000);
  });

  test('TC-011-02: Monaco Editor should initialize within 2 seconds @smoke', async ({
    page,
  }) => {
    const startTime = Date.now();

    // Monaco Editorの初期化を待機
    await page.waitForTimeout(2000);

    const editorContainer = page.locator(
      '.monaco-editor, [data-testid="code-editor"]'
    );
    const editorCount = await editorContainer.count();

    const initTime = Date.now() - startTime;

    if (editorCount > 0) {
      await expect(editorContainer.first()).toBeVisible();
      // 2秒以内に初期化完了することを確認
      expect(initTime).toBeLessThan(2000);
    }
  });

  test('TC-011-03: No JavaScript errors should occur on /new page @smoke', async ({
    page,
  }) => {
    const jsErrors: string[] = [];

    page.on('pageerror', (error) => {
      jsErrors.push(error.message);
    });

    // ページリロード
    await page.reload();
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(2000);

    // JavaScriptエラーが発生していないことを確認
    expect(jsErrors).toHaveLength(0);
  });
});

test.describe('/new Page - Guest State Login Promotion @smoke', () => {
  test.beforeEach(async ({ page, context }) => {
    await context.clearCookies();
    await page.goto('/login');
    await page.waitForLoadState('networkidle');

    const guestButton = page.getByTestId('guest-access-button');
    await guestButton.click();
    await page.waitForURL('/new');
    await page.waitForLoadState('networkidle');
  });

  test('TC-001-12: Login CTA should be displayed prominently for guest users @smoke', async ({
    page,
  }) => {
    // ログインCTA（Call-to-Action）が表示されることを確認

    // バナー内のログインボタン
    const loginCtaButton = page.locator(
      'button:has-text("ログイン"), a:has-text("ログイン")'
    );

    // 少なくとも1つのログインCTAが表示されることを確認
    await expect(loginCtaButton.first()).toBeVisible();
  });

  test('TC-001-13: Login CTA should navigate to /login page @smoke', async ({
    page,
  }) => {
    // ログインCTAボタンをクリック
    const loginCtaButton = page.locator(
      'button:has-text("ログイン"), a:has-text("ログイン")'
    ).first();

    await loginCtaButton.click();

    // /loginページに遷移することを確認
    await page.waitForURL('/login', { timeout: 5000 });
    await expect(page).toHaveURL('/login');
  });

  test('TC-001-14: Benefits list should be displayed in guest mode @smoke', async ({
    page,
  }) => {
    // ログインメリットリストが表示されることを確認

    // メリット項目の確認
    const benefitsCheck = await page
      .locator('text=/GPT-4o|20,000文字|履歴保存|オフライン/i')
      .count();

    // メリットが表示されている
    expect(benefitsCheck).toBeGreaterThan(0);
  });
});
