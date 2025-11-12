import { Box, CircularProgress, styled } from '@mui/material';

/**
 * エディタ共通のスタイルコンポーネント
 */

export const EditorPane = styled(Box)(({ theme }) => ({
  flex: 1,
  display: 'flex',
  flexDirection: 'column',
  borderRight: `1px solid ${theme.palette.grey[200]}`,
  overflow: 'hidden',
  minHeight: 0,

  '&:last-child': {
    borderRight: 'none',
  },

  [theme.breakpoints.down('md')]: {
    borderRight: 'none',
    borderBottom: `1px solid ${theme.palette.grey[200]}`,
    minHeight: '300px',

    '&:last-child': {
      borderBottom: 'none',
    },
  },
}));

export const EditorPaneHeader = styled(Box)(({ theme }) => ({
  padding: theme.spacing(1, 2),
  background: theme.palette.grey[50],
  borderBottom: `1px solid ${theme.palette.grey[200]}`,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',

  [theme.breakpoints.down('md')]: {
    padding: theme.spacing(0.5, 1), // モバイル: パディング削減（8px→4px）
    minHeight: '36px', // モバイル: 最小高さを固定
  },
}));

export const EditorPaneTitle = styled('span')(({ theme }) => ({
  fontSize: '0.75rem',
  fontWeight: 600,
  color: theme.palette.text.secondary,
  textTransform: 'uppercase',
  letterSpacing: '0.05em',

  [theme.breakpoints.down('md')]: {
    fontSize: '0.625rem', // モバイル: フォントサイズ削減（12px→10px）
  },
}));

export const EditorPaneActions = styled(Box)(({ theme }) => ({
  display: 'flex',
  gap: theme.spacing(1),
}));

export const ActionButton = styled('button')(({ theme }) => ({
  padding: '4px 8px',
  height: '28px', // 高さ明示（ボタン高さ一貫性保証）
  minHeight: '28px', // 最小高さも固定（モバイル対応）
  maxHeight: '28px', // 最大高さも固定（モバイルでの拡張防止）
  lineHeight: '20px', // 行の高さを明示（垂直中央揃え）
  background: 'white',
  border: `1px solid ${theme.palette.grey[300]}`,
  borderRadius: '4px',
  cursor: 'pointer',
  fontSize: '0.75rem',
  transition: 'all 150ms cubic-bezier(0.4, 0, 0.2, 1)',
  boxSizing: 'border-box', // ボーダーを含めた高さ計算
  display: 'inline-flex', // フレックスボックスで中央揃え
  alignItems: 'center', // 垂直中央揃え
  justifyContent: 'center', // 水平中央揃え

  '&:hover': {
    background: `${theme.palette.primary.light}14`,
    borderColor: theme.palette.primary.main,
  },

  [theme.breakpoints.down('md')]: {
    height: '28px', // モバイル: 高さを明示的に固定
    minHeight: '28px',
    maxHeight: '28px',
    padding: '4px 6px', // モバイル: パディング微調整
    fontSize: '0.625rem', // モバイル: フォントサイズ削減
  },
}));

export const MonacoEditorContainer = styled(Box)(({ theme }) => ({
  flex: 1,
  position: 'relative',
  width: '100%',
  minHeight: '300px',
  overflow: 'hidden',
  border: `2px solid ${theme.palette.grey[300]}`,
  borderRadius: theme.spacing(1),
  backgroundColor: '#fafafa',
  padding: '2px',
  transition: 'border-color 0.2s',
  '&:hover': {
    borderColor: theme.palette.primary[400],
  },
  '&:focus-within': {
    borderColor: theme.palette.primary[500],
    boxShadow: `0 0 0 3px ${theme.palette.primary[100]}`,
  },

  [theme.breakpoints.down('md')]: {
    minHeight: 0, // モバイル: minHeightをリセット
    height: '100%', // モバイル: 親の高さいっぱいに
    padding: 0, // モバイル: パディング削除（見切れ解消）
    border: `1px solid ${theme.palette.grey[300]}`, // モバイル: ボーダーを薄く
    borderRadius: 0, // モバイル: 角丸を削除して高さ確保
  },
}));

export const LoadingOverlay = styled(Box)(({ theme }) => ({
  position: 'absolute',
  top: 0,
  left: 0,
  right: 0,
  bottom: 0,
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  backgroundColor: 'rgba(255, 255, 255, 0.9)',
  zIndex: 10,
  gap: theme.spacing(2),
}));

export const LoadingSpinner = styled(Box)(({ theme }) => ({
  width: '40px',
  height: '40px',
  border: `4px solid ${theme.palette.grey[200]}`,
  borderTop: `4px solid ${theme.palette.primary.main}`,
  borderRadius: '50%',
  animation: 'spin 1s linear infinite',
  '@keyframes spin': {
    '0%': { transform: 'rotate(0deg)' },
    '100%': { transform: 'rotate(360deg)' },
  },
}));

export const LoadingText = styled(Box)(({ theme }) => ({
  fontSize: '14px',
  fontWeight: 500,
  color: theme.palette.text.secondary,
  textAlign: 'center',
  lineHeight: 1.6,
}));

export const LoadingBox = styled(Box)(({ theme }) => ({
  padding: theme.spacing(2),
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  color: theme.palette.text.secondary,
}));

export const LoadingIndicator = styled(CircularProgress)({
  marginRight: '8px',
});
