/**
 * XSS対策 - HTMLサニタイズユーティリティ
 *
 * DOMPurifyを使用してユーザー入力をサニタイズし、XSS攻撃を防止します。
 * SSR（Server-Side Rendering）とCSR（Client-Side Rendering）の両方に対応するため、
 * isomorphic-dompurifyを使用しています。
 */

import DOMPurify from 'isomorphic-dompurify';

/**
 * HTMLサニタイズ設定
 *
 * ALLOWED_TAGS: 許可するHTMLタグのホワイトリスト
 * ALLOWED_ATTR: 許可する属性のホワイトリスト
 * ALLOW_DATA_ATTR: data-*属性を許可するか（XSS攻撃に利用される可能性があるため無効化）
 */
const SANITIZE_CONFIG: DOMPurify.Config = {
  ALLOWED_TAGS: [
    'b',
    'i',
    'em',
    'strong',
    'a',
    'code',
    'pre',
    'p',
    'br',
    'ul',
    'ol',
    'li',
    'h1',
    'h2',
    'h3',
    'h4',
    'h5',
    'h6',
  ],
  ALLOWED_ATTR: ['href', 'target', 'rel', 'class'],
  ALLOW_DATA_ATTR: false,
};

/**
 * HTMLテキストをサニタイズ
 *
 * @param dirty - サニタイズ対象のHTML文字列
 * @returns サニタイズ済みのHTML文字列
 *
 * @example
 * ```typescript
 * const userInput = '<script>alert("XSS")</script><p>Hello</p>';
 * const safe = sanitizeHTML(userInput);
 * // 結果: '<p>Hello</p>'（scriptタグは除去される）
 * ```
 */
export const sanitizeHTML = (dirty: string): string => {
  return DOMPurify.sanitize(dirty, SANITIZE_CONFIG);
};

/**
 * コードスニペットをエスケープ
 *
 * HTMLエンティティをエスケープして、コードをそのまま表示できるようにします。
 * Monaco Editorなどのコード表示時に使用します。
 *
 * @param code - エスケープ対象のコード文字列
 * @returns エスケープ済みの文字列
 *
 * @example
 * ```typescript
 * const code = '<div>Hello</div>';
 * const escaped = sanitizeCode(code);
 * // 結果: '&lt;div&gt;Hello&lt;/div&gt;'
 * ```
 */
export const sanitizeCode = (code: string): string => {
  return code
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;')
    .replace(/\//g, '&#x2F;');
};

/**
 * URLをサニタイズ
 *
 * URLの形式を検証し、安全なプロトコル（http/https）のみを許可します。
 * javascript:やdata:などの危険なプロトコルをブロックします。
 *
 * @param url - サニタイズ対象のURL文字列
 * @returns 安全なURL（検証失敗時は空文字列）
 *
 * @example
 * ```typescript
 * const safeUrl = sanitizeURL('https://example.com');
 * // 結果: 'https://example.com'
 *
 * const dangerousUrl = sanitizeURL('javascript:alert("XSS")');
 * // 結果: ''（空文字列、危険なプロトコルのためブロック）
 * ```
 */
export const sanitizeURL = (url: string): string => {
  try {
    const parsed = new URL(url);
    // HTTPSまたはHTTPのみ許可
    if (!['https:', 'http:'].includes(parsed.protocol)) {
      throw new Error('Invalid protocol');
    }
    return parsed.toString();
  } catch {
    return '';
  }
};

/**
 * Markdownをサニタイズ
 *
 * Markdown形式のテキストをサニタイズします。
 * react-markdownと組み合わせて使用することで、安全にMarkdownを表示できます。
 *
 * @param markdown - サニタイズ対象のMarkdown文字列
 * @returns サニタイズ済みのMarkdown文字列
 *
 * @example
 * ```typescript
 * const userMarkdown = '# Title\n<script>alert("XSS")</script>';
 * const safe = sanitizeMarkdown(userMarkdown);
 * // 結果: '# Title\n'（scriptタグは除去される）
 * ```
 */
export const sanitizeMarkdown = (markdown: string): string => {
  // Markdownの基本的なサニタイズ（HTMLタグの除去）
  return DOMPurify.sanitize(markdown, {
    ALLOWED_TAGS: [],
    KEEP_CONTENT: true,
  });
};
