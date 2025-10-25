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
import { useEffect, useRef } from 'react';
import { detectLanguage } from '@/lib/utils/detectLanguage';

interface CodeEditorProps {
  value: string;
  onChange: (value: string) => void;
  maxLength: number;
  language?: string;
  height?: string;
  onLanguageChange?: (language: string) => void;
}

const CodeEditor = ({
  value,
  onChange,
  maxLength,
  language = 'javascript',
  height = '400px',
  onLanguageChange,
}: CodeEditorProps) => {
  const editorRef = useRef<editor.IStandaloneCodeEditor | null>(null);

  // 言語自動判定（値が変更されたときに実行）
  useEffect(() => {
    if (value && onLanguageChange) {
      const detectedLang = detectLanguage(value);
      onLanguageChange(detectedLang);
    }
  }, [value, onLanguageChange]);

  const handleEditorDidMount = (
    editor: editor.IStandaloneCodeEditor,
    _monaco: Monaco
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
          wordWrap: 'off', // 横スクロール可能にする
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

export default CodeEditor;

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
