'use client';

/**
 * Monaco Editorコンポーネント
 * VS Code同等のコードエディタ
 * - シンタックスハイライト
 * - 言語自動検出
 * - 文字数カウント（最大1,000 / 20,000文字）
 * - オフライン動作対応（CDN不使用）
 */

import { Box, styled, Typography } from '@mui/material';
import dynamic from 'next/dynamic';
import { useRef } from 'react';

// Monaco Editorの型定義（SSRエラー回避のためtype-onlyインポート）
// 動的インポートで読み込むため、型定義のみ使用
import type { Monaco } from '@monaco-editor/react';
import type { editor } from 'monaco-editor';

// Monaco Editorのローダーを完全にローカルバンドルに設定（CDN無効化）
import { loader } from '@monaco-editor/react';
import * as monaco from 'monaco-editor';

// CDNを使用せず、npmパッケージからMonacoを読み込む設定（オフライン対応）
loader.config({ monaco });

// Monaco EditorをSSRなしで動的インポート（ブラウザでのみ実行）
// SSR時のモジュール解決エラーを回避し、クライアントサイドでのみMonaco Editorを読み込む
const Editor = dynamic(
  () => {
    console.log('🔍 [Monaco] Starting dynamic import...');
    return import('@monaco-editor/react').then((module) => {
      console.log('🔍 [Monaco] Dynamic import completed successfully');
      return module;
    });
  },
  {
    ssr: false,
    loading: () => {
      console.log('🔍 [Monaco] Loading component displayed');
      return (
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            height: '400px',
            backgroundColor: 'grey.100',
          }}
        >
          <Typography variant="body2" color="text.secondary">
            エディタを読み込んでいます...
          </Typography>
        </Box>
      );
    },
  }
);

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
}: CodeEditorProps) => {
  const editorRef = useRef<editor.IStandaloneCodeEditor | null>(null);
  const isTruncatingRef = useRef(false); // 切り捨て処理中フラグ

  // Monaco EditorのWorker設定（beforeMountで実行、オフライン対応）
  const handleEditorWillMount = (_monaco: Monaco) => {
    console.log('🔧 [Monaco] Configuring worker environment...');

    // Monaco EditorのWorkerをローカルバンドルから読み込む設定
    if (typeof window !== 'undefined') {
      // @ts-ignore - Monaco Editorの内部API
      window.MonacoEnvironment = {
        getWorker(_: unknown, label: string) {
          // TypeScript/JavaScript用のWorker
          if (label === 'typescript' || label === 'javascript') {
            return new Worker(
              new URL(
                'monaco-editor/esm/vs/language/typescript/ts.worker',
                import.meta.url
              )
            );
          }
          // JSON用のWorker
          if (label === 'json') {
            return new Worker(
              new URL(
                'monaco-editor/esm/vs/language/json/json.worker',
                import.meta.url
              )
            );
          }
          // CSS用のWorker
          if (label === 'css' || label === 'scss' || label === 'less') {
            return new Worker(
              new URL(
                'monaco-editor/esm/vs/language/css/css.worker',
                import.meta.url
              )
            );
          }
          // HTML用のWorker
          if (label === 'html' || label === 'handlebars' || label === 'razor') {
            return new Worker(
              new URL(
                'monaco-editor/esm/vs/language/html/html.worker',
                import.meta.url
              )
            );
          }
          // デフォルトのEditor Worker
          return new Worker(
            new URL(
              'monaco-editor/esm/vs/editor/editor.worker',
              import.meta.url
            )
          );
        },
      };
    }

    console.log(
      '✅ [Monaco] Worker environment configured (local bundle, offline-ready)'
    );
  };

  const handleEditorDidMount = (
    editor: editor.IStandaloneCodeEditor,
    _monaco: Monaco
  ) => {
    editorRef.current = editor;
    console.log('✅ [Monaco] Editor mounted successfully');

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
        beforeMount={handleEditorWillMount}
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
