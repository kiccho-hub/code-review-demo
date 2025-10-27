/**
 * ブレークポイント定数
 * 仕様書準拠の統一されたレスポンシブ設計
 */

export const BREAKPOINTS = {
  // 仕様書準拠のブレークポイント
  MOBILE_MAX: 479, // モバイル上限（< 480px）
  TABLET_MIN: 480, // タブレット下限
  TABLET_MAX: 767, // タブレット上限（< 768px）
  DESKTOP_MIN: 768, // デスクトップ下限（>= 768px）

  // MUI標準との対応（既存コードとの互換性維持）
  xs: 0, // 0px ~
  sm: 600, // 600px ~ (MUIのsmデフォルト)
  md: 900, // 900px ~ (MUIのmdデフォルト)
  lg: 1200, // 1200px ~
  xl: 1536, // 1536px ~
} as const;

/**
 * デバイスタイプ判定カスタムフック
 */
import { useMediaQuery, useTheme } from '@mui/material';

export const useDeviceType = () => {
  const theme = useTheme();

  // 仕様書準拠のブレークポイント
  const isMobile = useMediaQuery(`(max-width: ${BREAKPOINTS.MOBILE_MAX}px)`);
  const isTablet = useMediaQuery(
    `(min-width: ${BREAKPOINTS.TABLET_MIN}px) and (max-width: ${BREAKPOINTS.TABLET_MAX}px)`
  );
  const isDesktop = useMediaQuery(`(min-width: ${BREAKPOINTS.DESKTOP_MIN}px)`);

  // MUI標準ブレークポイント（既存コードとの互換性）
  const isSmDown = useMediaQuery(theme.breakpoints.down('sm'));
  const isMdDown = useMediaQuery(theme.breakpoints.down('md'));

  return {
    // 仕様書準拠
    isMobile, // < 480px - Chat機能OFF、モバイルレイアウト
    isTablet, // 480-767px - 縦積み、Chat有効
    isDesktop, // >= 768px - 横並び、Chat有効

    // レイアウト判定
    canShowChat: !isMobile, // >= 480px でChat機能有効
    isVerticalLayout: isMobile || isTablet, // < 768px で縦積み

    // MUI互換（既存コード用）
    isSmDown,
    isMdDown,
  };
};
