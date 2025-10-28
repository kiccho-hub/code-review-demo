'use client';

/**
 * Monaco Editor ローカルバンドル設定
 *
 * @monaco-editor/reactにmonaco-editorパッケージを使用するよう指示し、
 * CDNフォールバックを防止する。
 *
 * 重要:
 * - この設定はクライアントコンポーネントでのみ実行される
 * - monaco-editorとmonaco-editor-webpack-pluginが必要
 * - Workerは自動的にバンドルされる
 */

import { loader } from '@monaco-editor/react';
import * as monaco from 'monaco-editor';

// windowが存在する場合のみloaderを設定（ブラウザ環境チェック）
if (typeof window !== 'undefined') {
  // loaderにローカルのmonaco-editorを使用するよう指示
  loader.config({ monaco });

  console.log(
    '✅ [Monaco Config] Configured to use local monaco-editor bundle'
  );
}
