'use client';

/**
 * Monaco Editor Worker設定（グローバル）
 *
 * アプリケーション起動時に一度だけ実行され、
 * Monaco EditorのWorkerをローカルバンドルから読み込む設定を行う。
 *
 * 重要:
 * - この設定は全てのMonaco Editorインスタンスで共有される
 * - app/layout.tsxの最上部でインポートすることで、エディタマウント前に設定が完了する
 * - CDNではなくnpmパッケージからWorkerを読み込むため、オフライン動作が可能
 */

import { loader } from '@monaco-editor/react';
import * as monaco from 'monaco-editor';

// Monaco EditorをCDNではなくローカルバンドルから読み込む設定
loader.config({ monaco });

// グローバルなMonacoEnvironment設定（ブラウザ環境でのみ実行）
if (typeof window !== 'undefined') {
  // @ts-ignore - Monaco Editorの内部API
  window.MonacoEnvironment = {
    /**
     * Monaco EditorがWorkerを必要とする際に呼び出される関数
     *
     * @param _ - workerId（使用しない）
     * @param label - Worker種別（'typescript', 'json', 'css', 'html', 'editorWorkerService'）
     * @returns Worker インスタンス
     */
    getWorker(_: unknown, label: string): Worker {
      console.log(`🔧 [Monaco Worker] Creating worker for: ${label}`);

      // TypeScript/JavaScript用のWorker
      if (label === 'typescript' || label === 'javascript') {
        return new Worker(
          new URL(
            'monaco-editor/esm/vs/language/typescript/ts.worker',
            import.meta.url
          ),
          { type: 'module' }
        );
      }

      // JSON用のWorker
      if (label === 'json') {
        return new Worker(
          new URL(
            'monaco-editor/esm/vs/language/json/json.worker',
            import.meta.url
          ),
          { type: 'module' }
        );
      }

      // CSS/SCSS/LESS用のWorker
      if (label === 'css' || label === 'scss' || label === 'less') {
        return new Worker(
          new URL(
            'monaco-editor/esm/vs/language/css/css.worker',
            import.meta.url
          ),
          { type: 'module' }
        );
      }

      // HTML/Handlebars/Razor用のWorker
      if (label === 'html' || label === 'handlebars' || label === 'razor') {
        return new Worker(
          new URL(
            'monaco-editor/esm/vs/language/html/html.worker',
            import.meta.url
          ),
          { type: 'module' }
        );
      }

      // デフォルトのEditor Worker（汎用エディタ機能）
      return new Worker(
        new URL('monaco-editor/esm/vs/editor/editor.worker', import.meta.url),
        { type: 'module' }
      );
    },
  };

  console.log('✅ [Monaco Worker] Global worker environment configured');
}
