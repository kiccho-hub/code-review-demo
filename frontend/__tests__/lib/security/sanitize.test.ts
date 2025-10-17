/**
 * XSS対策サニタイズユーティリティのテスト
 *
 * sanitize.tsの各関数が正しくXSS攻撃を防止できることを検証します。
 */

import {
  sanitizeHTML,
  sanitizeCode,
  sanitizeURL,
  sanitizeMarkdown,
} from '@/lib/security/sanitize';

describe('sanitizeHTML', () => {
  test('危険なscriptタグを除去すること', () => {
    // XSS攻撃パターン：scriptタグ
    const maliciousInput = '<script>alert("XSS")</script><p>Hello</p>';
    const result = sanitizeHTML(maliciousInput);

    expect(result).not.toContain('<script>');
    expect(result).toContain('<p>Hello</p>');
  });

  test('許可されたタグは残すこと', () => {
    // 正常な入力：許可されたタグのみ
    const safeInput = '<p>Hello <strong>World</strong></p>';
    const result = sanitizeHTML(safeInput);

    expect(result).toBe('<p>Hello <strong>World</strong></p>');
  });

  test('イベントハンドラー属性を除去すること', () => {
    // XSS攻撃パターン：イベントハンドラー
    const maliciousInput = '<a href="#" onclick="alert(\'XSS\')">Click</a>';
    const result = sanitizeHTML(maliciousInput);

    expect(result).not.toContain('onclick');
  });

  test('iframeタグを除去すること', () => {
    // XSS攻撃パターン：iframe
    const maliciousInput = '<iframe src="https://evil.com"></iframe>';
    const result = sanitizeHTML(maliciousInput);

    expect(result).not.toContain('<iframe');
  });
});

describe('sanitizeCode', () => {
  test('HTMLエンティティを正しくエスケープすること', () => {
    // コード中のHTML特殊文字をエスケープ
    const code = '<div>Hello & "World"</div>';
    const result = sanitizeCode(code);

    expect(result).toBe(
      '&lt;div&gt;Hello &amp; &quot;World&quot;&lt;&#x2F;div&gt;'
    );
  });

  test('スラッシュをエスケープすること', () => {
    // XSS攻撃パターン：閉じタグの回避
    const code = '</script>';
    const result = sanitizeCode(code);

    expect(result).toContain('&#x2F;');
  });

  test('クォートをエスケープすること', () => {
    // XSS攻撃パターン：属性値のエスケープ
    const code = 'const str = "Hello\'s World";';
    const result = sanitizeCode(code);

    expect(result).toContain('&quot;');
    expect(result).toContain('&#x27;');
  });
});

describe('sanitizeURL', () => {
  test('HTTPSのURLは許可すること', () => {
    // 正常なURL
    const url = 'https://example.com';
    const result = sanitizeURL(url);

    expect(result).toBe('https://example.com/');
  });

  test('HTTPのURLは許可すること', () => {
    // 正常なURL（HTTP）
    const url = 'http://example.com';
    const result = sanitizeURL(url);

    expect(result).toBe('http://example.com/');
  });

  test('javascript:プロトコルをブロックすること', () => {
    // XSS攻撃パターン：javascript:プロトコル
    const maliciousUrl = 'javascript:alert("XSS")';
    const result = sanitizeURL(maliciousUrl);

    expect(result).toBe('');
  });

  test('data:プロトコルをブロックすること', () => {
    // XSS攻撃パターン：data:プロトコル
    const maliciousUrl = 'data:text/html,<script>alert("XSS")</script>';
    const result = sanitizeURL(maliciousUrl);

    expect(result).toBe('');
  });

  test('不正な形式のURLをブロックすること', () => {
    // 不正なURL形式
    const invalidUrl = 'not a valid url';
    const result = sanitizeURL(invalidUrl);

    expect(result).toBe('');
  });
});

describe('sanitizeMarkdown', () => {
  test('Markdownのテキストはそのまま残すこと', () => {
    // 正常なMarkdown
    const markdown = '# Title\n\nHello **World**';
    const result = sanitizeMarkdown(markdown);

    expect(result).toContain('# Title');
    expect(result).toContain('Hello **World**');
  });

  test('HTMLタグを除去すること', () => {
    // Markdown中のHTMLタグ
    const markdownWithHTML = '# Title\n<script>alert("XSS")</script>\nHello';
    const result = sanitizeMarkdown(markdownWithHTML);

    expect(result).not.toContain('<script>');
    expect(result).toContain('# Title');
    expect(result).toContain('Hello');
  });
});
