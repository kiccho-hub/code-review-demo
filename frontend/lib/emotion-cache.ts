/**
 * Emotion Cache設定（MUI SSR対応）
 * Next.js App RouterでのEmotionスタイル適用を正しく処理するための設定
 */

import createCache from '@emotion/cache';

/**
 * クライアントサイド用Emotionキャッシュ生成関数
 * Next.js App Routerでは、SSRとCSRで同じキャッシュキーを使用することで
 * ハイドレーションエラーを防止する
 */
export const createEmotionCache = () => {
  return createCache({ key: 'css', prepend: true });
};
