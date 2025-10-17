/**
 * セキュリティヘッダーのE2Eテスト
 *
 * このテストでは、Next.jsアプリケーションが
 * 適切なセキュリティヘッダー（CSP等）を返すことを検証します。
 */

import { test, expect } from '@playwright/test';

test.describe('セキュリティヘッダー', () => {
  test('CSP（Content Security Policy）ヘッダーが設定されている', async ({
    page,
  }) => {
    // ホームページにアクセス
    const response = await page.goto('http://localhost:3000');

    // レスポンスヘッダーを取得
    const headers = response?.headers() || {};

    // CSPヘッダーの存在を確認
    expect(headers['content-security-policy']).toBeDefined();

    const csp = headers['content-security-policy'] || '';

    // 必須のCSPディレクティブを検証
    expect(csp).toContain("default-src 'self'");
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("base-uri 'self'");
    expect(csp).toContain("form-action 'self'");
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain('upgrade-insecure-requests');

    // script-src: Monaco Editor対応のため unsafe-eval を許可
    expect(csp).toContain('script-src');
    expect(csp).toContain("'unsafe-eval'");

    // style-src: Material-UI対応のため unsafe-inline を許可
    expect(csp).toContain('style-src');
    expect(csp).toContain("'unsafe-inline'");

    // connect-src: API接続先を確認
    expect(csp).toContain('connect-src');
    expect(csp).toContain('http://localhost:8000'); // バックエンドAPI
  });

  test('X-Frame-Options ヘッダーが DENY に設定されている', async ({
    page,
  }) => {
    // ホームページにアクセス
    const response = await page.goto('http://localhost:3000');

    // X-Frame-Options ヘッダーを検証
    const headers = response?.headers() || {};
    expect(headers['x-frame-options']).toBe('DENY');
  });

  test('X-Content-Type-Options ヘッダーが nosniff に設定されている', async ({
    page,
  }) => {
    // ホームページにアクセス
    const response = await page.goto('http://localhost:3000');

    // X-Content-Type-Options ヘッダーを検証
    const headers = response?.headers() || {};
    expect(headers['x-content-type-options']).toBe('nosniff');
  });

  test('Referrer-Policy ヘッダーが設定されている', async ({ page }) => {
    // ホームページにアクセス
    const response = await page.goto('http://localhost:3000');

    // Referrer-Policy ヘッダーを検証
    const headers = response?.headers() || {};
    expect(headers['referrer-policy']).toBe('strict-origin-when-cross-origin');
  });

  test('Permissions-Policy ヘッダーが設定されている', async ({ page }) => {
    // ホームページにアクセス
    const response = await page.goto('http://localhost:3000');

    // Permissions-Policy ヘッダーを検証
    const headers = response?.headers() || {};
    const permissionsPolicy = headers['permissions-policy'] || '';

    // 不要な機能が無効化されていることを確認
    expect(permissionsPolicy).toContain('geolocation=()');
    expect(permissionsPolicy).toContain('microphone=()');
    expect(permissionsPolicy).toContain('camera=()');
  });

  test('CSPヘッダーがすべてのページで設定されている', async ({ page }) => {
    // 複数のページで検証
    const pages = ['/', '/login', '/new'];

    for (const pagePath of pages) {
      const response = await page.goto(`http://localhost:3000${pagePath}`);
      const headers = response?.headers() || {};

      // CSPヘッダーの存在を確認
      expect(headers['content-security-policy']).toBeDefined();
    }
  });
});

test.describe('HTTPS強制（本番環境）', () => {
  test.skip('本番環境ではHTTPSが強制されている', async ({ page }) => {
    // Note: このテストは本番環境でのみ実行
    // ローカル開発環境ではスキップ

    // 本番環境のURL（環境変数から取得）
    const productionUrl = process.env.PRODUCTION_URL || 'https://example.com';

    // HTTP でアクセスを試みる
    const httpUrl = productionUrl.replace('https://', 'http://');
    const response = await page.goto(httpUrl);

    // HTTPS にリダイレクトされることを確認
    expect(response?.url()).toMatch(/^https:\/\//);
  });
});
