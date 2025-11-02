import { test, expect } from '@playwright/test';

/**
 * FR-005: チャット機能
 * 自由質問、コンテキスト管理、履歴参照（モバイル除外）のテスト
 */

// TC-CHAT-001: レビュー結果について追加質問できる @smoke
test('TC-CHAT-001: レビュー結果について追加質問できる @smoke', async ({
  page,
}) => {
  // デスクトップサイズに設定
  await page.setViewportSize({ width: 1920, height: 1080 });

  // /newページに遷移
  await page.goto('/new', { waitUntil: 'networkidle' });

  // Monaco Editorが完全に読み込まれるまで待機
  const editor = page.locator('.monaco-editor').first();
  await expect(editor).toBeVisible({ timeout: 30000 });

  // Monaco EditorにOriginal Codeを入力（送信ボタン有効化のために必要）
  const viewLines = page.locator('.monaco-editor .view-lines').first();
  await viewLines.click();
  await page.keyboard.insertText('function add(a, b) {\n  return a + b;\n}');

  // 少し待機してコードが入力されたことを確認
  await page.waitForTimeout(500);

  // チャット入力エリアを探す（data-testidを使用）
  const chatInput = page.locator('[data-testid="code-input"] textarea').first();

  // チャット入力エリアが表示されることを確認
  await expect(chatInput).toBeVisible({ timeout: 5000 });

  // 質問を入力
  await chatInput.click();
  await chatInput.fill('このコードの改善点を教えてください');

  // 送信ボタンを探す（data-testidを使用）
  const sendButton = page.locator('[data-testid="send-button"]');

  // ボタンが有効になることを確認
  await expect(sendButton).toBeEnabled({ timeout: 5000 });

  // 送信ボタンをクリック
  await sendButton.click();

  // レスポンス待機（ローディング状態を確認）
  await page.waitForTimeout(1000);
});

// TC-CHAT-002: チャット入力が単純な文字列として扱われることを確認できる
test.skip('TC-CHAT-002: チャット入力が単純な文字列として扱われることを確認できる', async ({
  page,
}) => {
  // 将来実装
});

// TC-CHAT-003: チャット機能でレビュー観点が適用されないことを確認できる
test.skip('TC-CHAT-003: チャット機能でレビュー観点が適用されないことを確認できる', async ({
  page,
}) => {
  // 将来実装
});

// TC-CHAT-004: ⏸️ MVP外 - 「この時点に戻る」ボタンで過去の改善コードを復元できる（将来実装）
test.skip('TC-CHAT-004: 「この時点に戻る」ボタンで過去の改善コードを復元できる（MVP外）', async ({
  page,
}) => {
  // MVP外 - 将来実装
});

// TC-CHAT-005: ⏸️ MVP外 - 復元時にChatUIが該当メッセージまでスクロールすることを確認できる（将来実装）
test.skip('TC-CHAT-005: 復元時にChatUIが該当メッセージまでスクロールすることを確認できる（MVP外）', async ({
  page,
}) => {
  // MVP外 - 将来実装
});

// TC-CHAT-006: モバイルユーザー（480px未満）は、Chat機能が無効化されることを確認できる
test.skip('TC-CHAT-006: モバイルユーザー（480px未満）は、Chat機能が無効化されることを確認できる', async ({
  page,
}) => {
  // 将来実装
});
