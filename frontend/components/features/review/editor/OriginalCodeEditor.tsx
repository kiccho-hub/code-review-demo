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
  MonacoEditorContainer,
} from './EditorCommon';

const MonacoEditor = dynamic(() => import('@monaco-editor/react'), {
  ssr: false,
});

interface OriginalCodeEditorProps {
  code: string;
  language: string;
  isMonacoConfigured: boolean;
  onCodeChange: (code: string) => void;
  onClear: () => void;
  onMount?: (editor: any, monaco: any) => void;
}

/**
 * Original Codeエディタコンポーネント
 */
const OriginalCodeEditor = ({
  code,
  language,
  isMonacoConfigured,
  onCodeChange,
  onClear,
  onMount,
}: OriginalCodeEditorProps) => {
  return (
    <EditorPane data-testid="original-code-pane">
      <EditorPaneHeader>
        <EditorPaneTitle>Original Code</EditorPaneTitle>
        <EditorPaneActions>
          <ActionButton onClick={onClear}>クリア</ActionButton>
        </EditorPaneActions>
      </EditorPaneHeader>
      <MonacoEditorContainer>
        {isMonacoConfigured ? (
          <MonacoEditor
            height="100%"
            value={code}
            language={language ? language.toLowerCase() : 'javascript'}
            theme="vs-light"
            onChange={(value) => onCodeChange(value || '')}
            onMount={onMount}
            options={{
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

export default OriginalCodeEditor;
