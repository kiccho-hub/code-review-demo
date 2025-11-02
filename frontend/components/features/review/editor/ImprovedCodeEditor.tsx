'use client';

import dynamic from 'next/dynamic';
import { useCallback } from 'react';
import {
  ActionButton,
  EditorPane,
  EditorPaneActions,
  EditorPaneHeader,
  EditorPaneTitle,
  LoadingBox,
  LoadingOverlay,
  LoadingSpinner,
  LoadingText,
  MonacoEditorContainer,
} from './EditorCommon';

const MonacoEditor = dynamic(() => import('@monaco-editor/react'), {
  ssr: false,
});

interface ImprovedCodeEditorProps {
  code: string;
  language: string;
  isMonacoConfigured: boolean;
  isGenerating: boolean;
  onCopy: () => void;
  onApply: () => void;
}

/**
 * Improved Codeエディタコンポーネント（読み取り専用）
 */
const ImprovedCodeEditor = ({
  code,
  language,
  isMonacoConfigured,
  isGenerating,
  onCopy,
  onApply,
}: ImprovedCodeEditorProps) => {
  const handleCopy = useCallback(() => {
    navigator.clipboard.writeText(code);
    onCopy();
  }, [code, onCopy]);

  return (
    <EditorPane data-testid="improved-code-pane">
      <EditorPaneHeader>
        <EditorPaneTitle>Improved Code</EditorPaneTitle>
        <EditorPaneActions>
          <ActionButton onClick={handleCopy}>コピー</ActionButton>
          <ActionButton onClick={onApply}>適用</ActionButton>
        </EditorPaneActions>
      </EditorPaneHeader>
      <MonacoEditorContainer>
        {/* レビュー生成中のローディング表示 */}
        {isGenerating && (
          <LoadingOverlay>
            <LoadingSpinner />
            <LoadingText>
              レビューを生成中です。
              <br />
              レビュー内容はChatから確認できます。
            </LoadingText>
          </LoadingOverlay>
        )}
        {isMonacoConfigured ? (
          <MonacoEditor
            height="100%"
            value={code}
            language={language ? language.toLowerCase() : 'javascript'}
            theme="vs-light"
            options={{
              readOnly: true,
              minimap: { enabled: false },
              fontSize: 14,
              lineNumbers: 'on',
              scrollBeyondLastLine: false,
              wordWrap: 'off',
              automaticLayout: true,
              lineNumbersMinChars: 3,
              glyphMargin: false,
              folding: false,
              lineDecorationsWidth: 12,
            }}
          />
        ) : (
          <LoadingBox>エディター初期化中...</LoadingBox>
        )}
      </MonacoEditorContainer>
    </EditorPane>
  );
};

export default ImprovedCodeEditor;
