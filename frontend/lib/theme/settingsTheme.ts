/**
 * 設定ページ用のMUIテーマ拡張
 * デザイントークン（design-tokens.css）をMUIテーマにマッピング
 */

import { createTheme } from '@mui/material/styles';

// MUIテーマの型拡張
declare module '@mui/material/styles' {
  interface Palette {
    neutral: {
      50: string;
      100: string;
      200: string;
      300: string;
      400: string;
      500: string;
      600: string;
      700: string;
      800: string;
      900: string;
    };
  }

  interface PaletteOptions {
    neutral?: {
      50: string;
      100: string;
      200: string;
      300: string;
      400: string;
      500: string;
      600: string;
      700: string;
      800: string;
      900: string;
    };
  }

  interface PaletteColor {
    50?: string;
    100?: string;
    200?: string;
    300?: string;
    400?: string;
    500?: string;
    600?: string;
    700?: string;
    800?: string;
    900?: string;
  }

  interface SimplePaletteColorOptions {
    50?: string;
    100?: string;
    200?: string;
    300?: string;
    400?: string;
    500?: string;
    600?: string;
    700?: string;
    800?: string;
    900?: string;
  }

  interface TypographyVariants {
    fontFamilyMono: string;
  }

  interface TypographyVariantsOptions {
    fontFamilyMono?: string;
  }
}

// デザイントークンからMUIテーマへのマッピング
export const settingsTheme = createTheme({
  palette: {
    // Primary - Deep Blue
    primary: {
      50: '#EFF6FF',
      100: '#DBEAFE',
      200: '#BFDBFE',
      300: '#93C5FD',
      400: '#60A5FA',
      500: '#3B82F6', // main
      600: '#2563EB',
      700: '#1D4ED8',
      800: '#1E40AF',
      900: '#0A1929',
      main: '#3B82F6',
      light: '#60A5FA',
      dark: '#2563EB',
      contrastText: '#FFFFFF',
    },
    // Secondary - Violet
    secondary: {
      50: '#FAF5FF',
      100: '#F3E8FF',
      200: '#E9D5FF',
      300: '#D8B4FE',
      400: '#C084FC',
      500: '#8B5CF6', // main
      600: '#7C3AED',
      700: '#6D28D9',
      800: '#5B21B6',
      900: '#4C1D95',
      main: '#8B5CF6',
      light: '#C084FC',
      dark: '#7C3AED',
      contrastText: '#FFFFFF',
    },
    // Semantic Colors
    success: {
      50: '#F0FDF4',
      100: '#DCFCE7',
      200: '#BBF7D0',
      300: '#86EFAC',
      400: '#4ADE80',
      500: '#22C55E',
      600: '#16A34A',
      700: '#15803D',
      800: '#166534',
      900: '#14532D',
      main: '#22C55E',
      light: '#4ADE80',
      dark: '#16A34A',
    },
    warning: {
      50: '#FFFBEB',
      100: '#FEF3C7',
      200: '#FDE68A',
      300: '#FCD34D',
      400: '#FBBF24',
      500: '#F59E0B',
      600: '#D97706',
      700: '#B45309',
      800: '#92400E',
      900: '#78350F',
      main: '#F59E0B',
      light: '#FBBF24',
      dark: '#D97706',
    },
    error: {
      50: '#FEF2F2',
      100: '#FEE2E2',
      200: '#FECACA',
      300: '#FCA5A5',
      400: '#F87171',
      500: '#EF4444',
      600: '#DC2626',
      700: '#B91C1C',
      800: '#991B1B',
      900: '#7F1D1D',
      main: '#EF4444',
      light: '#F87171',
      dark: '#DC2626',
    },
    info: {
      50: '#F0F9FF',
      100: '#E0F2FE',
      200: '#BAE6FD',
      300: '#7DD3FC',
      400: '#38BDF8',
      500: '#0EA5E9',
      600: '#0284C7',
      700: '#0369A1',
      800: '#075985',
      900: '#0C4A6E',
      main: '#0EA5E9',
      light: '#38BDF8',
      dark: '#0284C7',
    },
    // Neutral Colors
    grey: {
      50: '#F8FAFC',
      100: '#F1F5F9',
      200: '#E2E8F0',
      300: '#CBD5E1',
      400: '#94A3B8',
      500: '#64748B',
      600: '#475569',
      700: '#334155',
      800: '#1E293B',
      900: '#0F172A',
    },
    neutral: {
      50: '#F8FAFC',
      100: '#F1F5F9',
      200: '#E2E8F0',
      300: '#CBD5E1',
      400: '#94A3B8',
      500: '#64748B',
      600: '#475569',
      700: '#334155',
      800: '#1E293B',
      900: '#0F172A',
    },
  },
  typography: {
    // Font Families
    fontFamily:
      '-apple-system, BlinkMacSystemFont, "Segoe UI", "Roboto", "Helvetica Neue", Arial, sans-serif',
    fontFamilyMono:
      '"SF Mono", "Monaco", "Inconsolata", "Roboto Mono", "Courier New", monospace',
    // Font Sizes (Type Scale 1.250)
    fontSize: 16,
    h1: {
      fontSize: '3rem', // 48px（コントラスト強化のためさらに拡大）
      fontWeight: 700,
      lineHeight: 1.25,
    },
    h2: {
      fontSize: '2.25rem', // 36px（コントラスト強化のためさらに拡大）
      fontWeight: 700,
      lineHeight: 1.25,
    },
    h3: {
      fontSize: '1.875rem', // 30px（デスクトップ・モバイル共通、コントラスト強化）
      fontWeight: 700,
      lineHeight: 1.25,
    },
    h4: {
      fontSize: '1.25rem', // 20px
      fontWeight: 600,
      lineHeight: 1.25,
    },
    h5: {
      fontSize: '1.125rem', // 18px
      fontWeight: 600,
      lineHeight: 1.5,
    },
    h6: {
      fontSize: '1rem', // 16px
      fontWeight: 600,
      lineHeight: 1.5,
    },
    body1: {
      fontSize: '1rem', // 16px
      lineHeight: 1.5,
      '@media (max-width:600px)': {
        fontSize: '0.875rem', // 14px（モバイル: 小さく）
      },
    },
    body2: {
      fontSize: '0.875rem', // 14px
      lineHeight: 1.625,
      '@media (max-width:600px)': {
        fontSize: '0.8125rem', // 13px（モバイル: 小さく）
      },
    },
    caption: {
      fontSize: '0.75rem', // 12px
      lineHeight: 1.5,
      '@media (max-width:600px)': {
        fontSize: '0.6875rem', // 11px（モバイル: 小さく）
      },
    },
  },
  spacing: 8, // 8pxベース
  shape: {
    borderRadius: 8, // --radius-md
  },
  shadows: [
    'none', // 0
    '0 1px 2px 0 rgba(59, 130, 246, 0.05)', // 1 - xs
    '0 1px 3px 0 rgba(59, 130, 246, 0.1), 0 1px 2px -1px rgba(59, 130, 246, 0.1)', // 2 - sm
    '0 4px 6px -1px rgba(59, 130, 246, 0.1), 0 2px 4px -2px rgba(59, 130, 246, 0.1)', // 3 - md
    '0 10px 15px -3px rgba(59, 130, 246, 0.1), 0 4px 6px -4px rgba(59, 130, 246, 0.1)', // 4 - lg
    '0 20px 25px -5px rgba(59, 130, 246, 0.1), 0 8px 10px -6px rgba(59, 130, 246, 0.1)', // 5 - xl
    '0 25px 50px -12px rgba(59, 130, 246, 0.25)', // 6 - 2xl
    '0 1px 3px 0 rgba(59, 130, 246, 0.1)', // 7
    '0 1px 3px 0 rgba(59, 130, 246, 0.1)', // 8
    '0 1px 3px 0 rgba(59, 130, 246, 0.1)', // 9
    '0 1px 3px 0 rgba(59, 130, 246, 0.1)', // 10
    '0 1px 3px 0 rgba(59, 130, 246, 0.1)', // 11
    '0 1px 3px 0 rgba(59, 130, 246, 0.1)', // 12
    '0 1px 3px 0 rgba(59, 130, 246, 0.1)', // 13
    '0 1px 3px 0 rgba(59, 130, 246, 0.1)', // 14
    '0 1px 3px 0 rgba(59, 130, 246, 0.1)', // 15
    '0 1px 3px 0 rgba(59, 130, 246, 0.1)', // 16
    '0 1px 3px 0 rgba(59, 130, 246, 0.1)', // 17
    '0 1px 3px 0 rgba(59, 130, 246, 0.1)', // 18
    '0 1px 3px 0 rgba(59, 130, 246, 0.1)', // 19
    '0 1px 3px 0 rgba(59, 130, 246, 0.1)', // 20
    '0 1px 3px 0 rgba(59, 130, 246, 0.1)', // 21
    '0 1px 3px 0 rgba(59, 130, 246, 0.1)', // 22
    '0 1px 3px 0 rgba(59, 130, 246, 0.1)', // 23
    '0 1px 3px 0 rgba(59, 130, 246, 0.1)', // 24
  ],
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        html: {
          fontSize: 16,
          '@media (max-width:600px)': {
            fontSize: 14, // モバイル: 14px（全体が87.5%に縮小）
          },
        },
        // タッチデバイス最適化（Phase 14: Item #17）
        // Apple Human Interface Guidelines準拠（最小タップエリア44×44px）
        '@media (hover: none) and (pointer: coarse)': {
          // 最小タップエリア44×44pxの確保
          'button, a, [role="button"], .MuiIconButton-root': {
            minHeight: '44px !important',
            minWidth: '44px !important',
          },
          // スクロール慣性の有効化（iOS Safari最適化）
          '.scrollable, [data-scrollable="true"]': {
            WebkitOverflowScrolling: 'touch',
          },
        },
      },
    },
    MuiButton: {
      styleOverrides: {
        root: {
          textTransform: 'none', // ボタンテキストを小文字に変換しない
          fontWeight: 500,
          borderRadius: '0.5rem', // --radius-md
          transition: 'all 150ms cubic-bezier(0.4, 0, 0.2, 1)',
        },
        containedPrimary: {
          '&:hover': {
            boxShadow: '0 4px 6px -1px rgba(59, 130, 246, 0.1)',
          },
        },
      },
    },
    MuiTextField: {
      styleOverrides: {
        root: {
          '& .MuiOutlinedInput-root': {
            borderRadius: '0.5rem', // --radius-md
            '&:hover .MuiOutlinedInput-notchedOutline': {
              borderColor: '#94A3B8', // neutral-400
            },
            '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
              borderWidth: '1px',
              boxShadow: '0 0 0 3px rgba(59, 130, 246, 0.1)',
            },
          },
        },
      },
    },
    MuiAlert: {
      styleOverrides: {
        root: {
          borderRadius: '0.5rem', // --radius-md
        },
      },
    },
  },
});
