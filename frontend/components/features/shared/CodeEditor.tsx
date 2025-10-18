'use client';

/**
 * Monaco Editorコンポーネント
 * VS Code同等のコードエディタ
 * - シンタックスハイライト
 * - 言語自動検出
 * - 文字数カウント（最大1,000 / 20,000文字）
 */

import Editor, { type Monaco } from '@monaco-editor/react';
import { Box, styled, Typography } from '@mui/material';
import type { editor } from 'monaco-editor';
import { useRef } from 'react';

interface CodeEditorProps {
  value: string;
  onChange: (value: string) => void;
  maxLength: number;
  language?: string;
  height?: string;
}

export const CodeEditor = ({
  value,
  onChange,
  maxLength,
  language = 'javascript',
  height = '400px',
}: CodeEditorProps) => {
  const editorRef = useRef<editor.IStandaloneCodeEditor | null>(null);

  const handleEditorDidMount = (
    editor: editor.IStandaloneCodeEditor,
    monaco: Monaco
  ) => {
    editorRef.current = editor;

    // 文字数制限のバリデーション
    editor.onDidChangeModelContent(() => {
      const content = editor.getValue();
      if (content.length > maxLength) {
        // 最大文字数を超えた場合、前の値に戻す
        editor.setValue(value);
        alert(
          `コードは${maxLength.toLocaleString()}文字以内で入力してください`
        );
      }
    });
  };

  return (
    <EditorContainer>
      {/* 文字数カウント表示 */}
      <CounterBar>
        <Typography variant="caption" color="text.secondary">
          言語: {language}
        </Typography>
        <Typography
          variant="caption"
          color={
            value.length > maxLength * 0.9 ? 'error.main' : 'text.secondary'
          }
        >
          {value.length.toLocaleString()} / {maxLength.toLocaleString()}文字
        </Typography>
      </CounterBar>

      <Editor
        height={height}
        language={language}
        value={value}
        onChange={(val) => onChange(val || '')}
        onMount={handleEditorDidMount}
        theme="vs-light"
        options={{
          minimap: { enabled: false },
          fontSize: 14,
          lineNumbers: 'on',
          scrollBeyondLastLine: false,
          wordWrap: 'on',
          automaticLayout: true,
          tabSize: 2,
          insertSpaces: true,
          formatOnPaste: true,
          formatOnType: true,
        }}
      />
    </EditorContainer>
  );
};

const EditorContainer = styled(Box)(({ theme }) => ({
  border: '1px solid',
  borderColor: theme.palette.divider,
  borderRadius: theme.shape.borderRadius,
  overflow: 'hidden',
}));

const CounterBar = styled(Box)(({ theme }) => ({
  display: 'flex',
  justifyContent: 'space-between',
  padding: theme.spacing(1),
  backgroundColor: theme.palette.grey[100],
}));
