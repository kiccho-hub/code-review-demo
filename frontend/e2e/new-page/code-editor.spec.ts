import { test, expect } from '@playwright/test';

/**
 * FR-001: コードエディタ機能
 * Monaco Editor統合、ファイルアップロード、言語自動判定のテスト
 */

// TC-CODE-EDITOR-001: Monaco Editorでコードを入力・編集できる @smoke
test('TC-CODE-EDITOR-001: Monaco Editorでコードを入力・編集できる @smoke', async ({
  page,
}) => {
  // /newページに遷移
  await page.goto('/new', { waitUntil: 'networkidle' });

  // Monaco Editorが完全に読み込まれるまで待機（長めのタイムアウト）
  const editor = page.locator('.monaco-editor').first();
  await expect(editor).toBeVisible({ timeout: 30000 });

  // Monaco Editorのview-linesをクリックしてフォーカス
  const viewLines = page.locator('.monaco-editor .view-lines').first();
  await viewLines.click();

  // キーボードでコードを入力（pressSequentiallyを使用して遅延付きで入力）
  await page.keyboard.insertText('console.log("Hello, World!");');

  // 入力されたコードが表示されていることを確認
  await expect(page.locator('.view-lines').first()).toContainText(
    'Hello, World!',
    {
      timeout: 10000,
    }
  );
});

/**
 * TC-CODE-EDITOR-002: ファイルをドラッグ&ドロップまたはアップロードボタンでコードを取り込める
 * ⚠️ MVP版では未実装 - 将来の拡張機能として予定
 *
 * 未実装理由:
 * - MVP版ではコードの直接入力のみサポート
 * - ファイルアップロード機能は本番環境での需要を確認後に実装
 */
test.skip('TC-CODE-EDITOR-002: ファイルをドラッグ&ドロップまたはアップロードボタンでコードを取り込める', async ({
  page,
}) => {
  // ⏸️ MVP版では未実装
});

// TC-CODE-EDITOR-003: 対応言語（JavaScript、TypeScript、Python等）のシンタックスハイライトを利用できる
test.skip('TC-CODE-EDITOR-003: 対応言語（JavaScript、TypeScript、Python等）のシンタックスハイライトを利用できる', async ({
  page,
}) => {
  // 将来実装
});

// TC-CODE-EDITOR-004: 言語ドロップダウンから手動で言語を選択できる
test.skip('TC-CODE-EDITOR-004: 言語ドロップダウンから手動で言語を選択できる', async ({
  page,
}) => {
  // 将来実装
});

// TC-CODE-EDITOR-005: 改善後のコード全体をクリップボードにコピーできる
test.skip('TC-CODE-EDITOR-005: 改善後のコード全体をクリップボードにコピーできる', async ({
  page,
}) => {
  // 将来実装
});
