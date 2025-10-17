/**
 * Material-UI テーマ設定
 * design-tokens.cssのデザイントークンをMaterial-UIテーマに移植
 */

import { createTheme } from '@mui/material/styles';

export const theme = createTheme({
  // カラーパレット（design-tokens.cssから移植）
  palette: {
    primary: {
      main: '#3B82F6', // --color-primary-500
      light: '#60A5FA', // --color-primary-400
      dark: '#2563EB', // --color-primary-600
      contrastText: '#fff',
    },
    secondary: {
      main: '#8B5CF6', // --color-secondary-500
      light: '#C084FC', // --color-secondary-400
      dark: '#7C3AED', // --color-secondary-600
      contrastText: '#fff',
    },
    error: {
      main: '#EF4444', // --color-error-500
      light: '#F87171', // --color-error-400
      dark: '#DC2626', // --color-error-600
    },
    warning: {
      main: '#F59E0B', // --color-warning-500
      light: '#FBBF24', // --color-warning-400
      dark: '#D97706', // --color-warning-600
    },
    info: {
      main: '#0EA5E9', // --color-info-500
      light: '#38BDF8', // --color-info-400
      dark: '#0284C7', // --color-info-600
    },
    success: {
      main: '#22C55E', // --color-success-500
      light: '#4ADE80', // --color-success-400
      dark: '#16A34A', // --color-success-600
    },
    background: {
      default: '#F8FAFC', // --color-neutral-50
      paper: '#FFFFFF',
    },
    text: {
      primary: '#0F172A', // --color-neutral-900
      secondary: '#475569', // --color-neutral-600
    },
  },

  // タイポグラフィ（Type Scale 1.250）
  typography: {
    fontFamily: [
      '-apple-system',
      'BlinkMacSystemFont',
      '"Segoe UI"',
      'Roboto',
      '"Helvetica Neue"',
      'Arial',
      'sans-serif',
    ].join(','),
    h1: {
      fontSize: '2.25rem', // 36px - --font-size-4xl
      fontWeight: 700,
      lineHeight: 1.25,
    },
    h2: {
      fontSize: '1.875rem', // 30px - --font-size-3xl
      fontWeight: 700,
      lineHeight: 1.25,
    },
    h3: {
      fontSize: '1.5rem', // 24px - --font-size-2xl
      fontWeight: 600,
      lineHeight: 1.25,
    },
    h4: {
      fontSize: '1.25rem', // 20px - --font-size-xl
      fontWeight: 600,
      lineHeight: 1.25,
    },
    h5: {
      fontSize: '1.125rem', // 18px - --font-size-lg
      fontWeight: 600,
      lineHeight: 1.25,
    },
    h6: {
      fontSize: '1rem', // 16px - --font-size-base
      fontWeight: 600,
      lineHeight: 1.25,
    },
    body1: {
      fontSize: '1rem', // 16px - --font-size-base
      lineHeight: 1.5,
    },
    body2: {
      fontSize: '0.875rem', // 14px - --font-size-sm
      lineHeight: 1.5,
    },
    button: {
      textTransform: 'none', // ボタンテキストを小文字のままにする
      fontWeight: 500,
    },
  },

  // シェイプ（ボーダー半径）
  shape: {
    borderRadius: 8, // --radius-md
  },

  // スペーシング（8pxベース）
  spacing: 8,

  // コンポーネントスタイルのオーバーライド
  components: {
    MuiButton: {
      styleOverrides: {
        root: {
          boxShadow: 'none',
          transition: 'all 200ms cubic-bezier(0.4, 0, 0.2, 1)',
          '&:hover': {
            boxShadow: '0 10px 25px -5px rgba(59, 130, 246, 0.3)', // --shadow-primary
            transform: 'translateY(-1px)',
          },
        },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          boxShadow: '0 2px 4px -1px rgba(0, 0, 0, 0.06)', // --shadow-sm
          transition: 'all 200ms cubic-bezier(0.4, 0, 0.2, 1)',
          '&:hover': {
            boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.08)', // --shadow-md
            transform: 'translateY(-2px)',
          },
        },
      },
    },
    MuiTextField: {
      defaultProps: {
        variant: 'outlined',
      },
      styleOverrides: {
        root: {
          '& .MuiOutlinedInput-root': {
            transition: 'all 200ms cubic-bezier(0.4, 0, 0.2, 1)',
            '&:hover': {
              boxShadow: '0 0 0 2px rgba(59, 130, 246, 0.1)',
            },
            '&.Mui-focused': {
              boxShadow: '0 0 0 2px rgba(59, 130, 246, 0.2)',
            },
          },
        },
      },
    },
  },
});
