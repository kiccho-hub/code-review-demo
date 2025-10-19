'use client';

/**
 * Monaco Diff Viewerコンポーネント
 * 修正前後のコードを並べて比較表示する
 */

import { DiffEditor } from '@monaco-editor/react';
import { Box, Typography, styled } from '@mui/material';

interface DiffViewerProps {
  originalCode: string;
  modifiedCode: string;
  language?: string;
}

export const DiffViewer = ({
  originalCode,
  modifiedCode,
  language = 'plaintext',
}: DiffViewerProps) => {
  return (
    <DiffViewerContainer>
      <DiffViewerHeader>
        <HeaderTitle variant="h6">コード比較</HeaderTitle>
        <HeaderDescription variant="body2">
          左：修正前 / 右：修正後
        </HeaderDescription>
      </DiffViewerHeader>

      <EditorWrapper>
        <DiffEditor
          height="500px"
          language={language}
          original={originalCode}
          modified={modifiedCode}
          theme="vs-light"
          options={{
            readOnly: true,
            renderSideBySide: true,
            enableSplitViewResizing: false,
            minimap: { enabled: false },
            fontSize: 14,
            lineNumbers: 'on',
            scrollBeyondLastLine: false,
            wordWrap: 'on',
            renderWhitespace: 'boundary',
            automaticLayout: true,
          }}
        />
      </EditorWrapper>
    </DiffViewerContainer>
  );
};

const DiffViewerContainer = styled(Box)(({ theme }) => ({
  width: '100%',
  borderRadius: theme.spacing(2),
  border: `1px solid ${theme.palette.grey[300]}`,
  overflow: 'hidden',
  backgroundColor: 'white',
  boxShadow: '0 1px 3px rgba(0, 0, 0, 0.05)',
}));

const DiffViewerHeader = styled(Box)(({ theme }) => ({
  padding: theme.spacing(2, 3),
  borderBottom: `1px solid ${theme.palette.grey[200]}`,
  backgroundColor: theme.palette.grey[50],
}));

const HeaderTitle = styled(Typography)(({ theme }) => ({
  fontSize: '18px',
  fontWeight: 600,
  color: theme.palette.grey[800],
  marginBottom: theme.spacing(0.5),
})) as typeof Typography;

const HeaderDescription = styled(Typography)(({ theme }) => ({
  fontSize: '14px',
  color: theme.palette.grey[600],
})) as typeof Typography;

const EditorWrapper = styled(Box)(({ theme }) => ({
  backgroundColor: 'white',
  '& .monaco-editor': {
    // Monaco Editorのカスタムスタイル
    fontFamily: "'Menlo', 'Monaco', 'Courier New', monospace",
  },
  [theme.breakpoints.down('md')]: {
    // モバイルでは高さを少し低く
    '& .monaco-editor': {
      height: '400px !important',
    },
  },
}));
