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
  const isTruncatingRef = useRef(false); // 切り捨て処理中フラグ

  // 言語自動判定（値が変更されたときに実行）
  useEffect(() => {
    const detectAndSetLanguage = async () => {
      if (value && onLanguageChange) {
        const detectedLang = await detectLanguage(value);
        onLanguageChange(detectedLang);
      }
    };

    detectAndSetLanguage();
  }, [value, onLanguageChange]);

  const handleEditorDidMount = (
    editor: editor.IStandaloneCodeEditor,
    _monaco: Monaco
  ) => {
    editorRef.current = editor;

    // 文字数制限のバリデーション
    editor.onDidChangeModelContent(() => {
      // 切り捨て処理中は無限ループ防止のためスキップ
      if (isTruncatingRef.current) {
        return;
      }

      const content = editor.getValue();
      if (content.length > maxLength) {
        // 切り捨てフラグをON
        isTruncatingRef.current = true;

        // 最大文字数で切り捨て（ペースト内容を可能な限り反映）
        const truncated = content.substring(0, maxLength);
        editor.setValue(truncated);

        // カーソルを末尾に移動（ユーザビリティ向上）
        const model = editor.getModel();
        if (model) {
          const lastLine = model.getLineCount();
          const lastColumn = model.getLineMaxColumn(lastLine);
          editor.setPosition({ lineNumber: lastLine, column: lastColumn });
        }

        // ユーザーに通知
        alert(
          `コードは${maxLength.toLocaleString()}文字以内で入力してください。\n最初の${maxLength.toLocaleString()}文字まで反映されました。`
        );

        // 切り捨てフラグをOFF（次回のイベント用）
        setTimeout(() => {
          isTruncatingRef.current = false;
        }, 0);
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
          // 行番号の余白設定
          lineNumbersMinChars: 3, // 行番号の最小文字数（狭くする）
          glyphMargin: false, // グリフマージンを無効化（余白削減）
          folding: false, // 折りたたみ機能を無効化（余白削減）
          lineDecorationsWidth: 12, // 行番号とコードの間の余白（12px）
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
