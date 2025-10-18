'use client';

import { Box } from '@mui/material';
import { styled } from '@mui/material/styles';

/**
 * Bannerコンポーネントのプロパティ型定義
 */
interface BannerProps {
  /**
   * バナーの種類（info/warning/error）
   */
  variant?: 'info' | 'warning' | 'error';

  /**
   * バナーに表示するメインテキスト
   */
  message: string;

  /**
   * バナー左側に表示する絵文字アイコン
   */
  icon?: string;

  /**
   * アクションボタンのラベル（省略可能）
   */
  actionLabel?: string;

  /**
   * アクションボタンのクリックハンドラー（省略可能）
   */
  onAction?: () => void;

  /**
   * バナーを閉じるボタンを表示するか
   */
  closeable?: boolean;

  /**
   * 閉じるボタンのクリックハンドラー（省略可能）
   */
  onClose?: () => void;
}

/**
 * Bannerコンポーネント
 *
 * ページ上部に表示される通知バナー。
 * info（青）、warning（黄）、error（赤）の3種類のバリアントがある。
 *
 * 使用例:
 * ```tsx
 * <Banner
 *   variant="warning"
 *   message="GPT-4oを有効化して、より高度なコードレビューを受けましょう"
 *   icon="⚡"
 *   actionLabel="APIキーを登録する"
 *   onAction={() => router.push('/settings')}
 * />
 * ```
 */
const Banner = ({
  variant = 'info',
  message,
  icon = '💡',
  actionLabel,
  onAction,
  closeable = false,
  onClose,
}: BannerProps) => {
  return (
    <BannerContainer variant={variant} data-testid={`banner-${variant}`}>
      <BannerContent>
        <BannerIcon>{icon}</BannerIcon>
        <BannerText>{message}</BannerText>
      </BannerContent>

      <BannerActions>
        {actionLabel && onAction && (
          <BannerActionButton
            onClick={onAction}
            variant={variant}
            data-testid="banner-action-button"
          >
            {actionLabel}
          </BannerActionButton>
        )}
        {closeable && onClose && (
          <CloseButton
            onClick={onClose}
            aria-label="バナーを閉じる"
            data-testid="banner-close-button"
          >
            <svg viewBox="0 0 20 20" fill="currentColor" width="20" height="20">
              <path
                fillRule="evenodd"
                d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
                clipRule="evenodd"
              />
            </svg>
          </CloseButton>
        )}
      </BannerActions>
    </BannerContainer>
  );
};

export default Banner;

/**
 * バナーコンテナ（バリアントに応じて背景色・ボーダーを変更）
 */
const BannerContainer = styled(Box)<{ variant: 'info' | 'warning' | 'error' }>(
  ({ theme, variant }) => {
    // バリアント別のスタイル定義
    const variantStyles = {
      info: {
        background: 'linear-gradient(90deg, #DBEAFE 0%, #BFDBFE 100%)', // blue-100 to blue-200
        borderBottom: '1px solid #93C5FD', // blue-300
      },
      warning: {
        background: 'linear-gradient(90deg, #FEF3C7 0%, #FDE68A 100%)', // yellow-100 to yellow-200
        borderBottom: '1px solid #FCD34D', // yellow-300
      },
      error: {
        background: 'linear-gradient(90deg, #FEE2E2 0%, #FECACA 100%)', // red-100 to red-200
        borderBottom: '1px solid #FCA5A5', // red-300
      },
    };

    return {
      padding: `${theme.spacing(3)} ${theme.spacing(6)}`,
      ...variantStyles[variant],
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: theme.spacing(4),
      [theme.breakpoints.down('sm')]: {
        padding: `${theme.spacing(2)} ${theme.spacing(3)}`,
        flexDirection: 'column',
        alignItems: 'flex-start',
        gap: theme.spacing(2),
      },
    };
  }
);

/**
 * バナーコンテンツ（アイコン + テキスト）
 */
const BannerContent = styled(Box)(({ theme }) => ({
  display: 'flex',
  alignItems: 'center',
  gap: theme.spacing(3),
}));

/**
 * バナーアイコン（絵文字）
 */
const BannerIcon = styled('span')({
  fontSize: '1.5rem', // 24px
  flexShrink: 0,
});

/**
 * バナーテキスト
 */
const BannerText = styled('span')(({ theme }) => ({
  fontSize: '0.875rem', // 14px
  color: '#1F2937', // neutral-800
  lineHeight: 1.6,
  [theme.breakpoints.down('sm')]: {
    fontSize: '0.8125rem', // 13px
  },
}));

/**
 * バナーアクション（ボタン群のコンテナ）
 */
const BannerActions = styled(Box)(({ theme }) => ({
  display: 'flex',
  alignItems: 'center',
  gap: theme.spacing(2),
  [theme.breakpoints.down('sm')]: {
    width: '100%',
  },
}));

/**
 * バナーアクションボタン（バリアント別スタイル）
 */
const BannerActionButton = styled('button')<{
  variant: 'info' | 'warning' | 'error';
}>(({ theme, variant }) => {
  // バリアント別のボタンカラー
  const buttonStyles = {
    info: {
      backgroundColor: '#3B82F6', // blue-500
      '&:hover': {
        backgroundColor: '#2563EB', // blue-600
      },
    },
    warning: {
      backgroundColor: '#F59E0B', // yellow-500
      '&:hover': {
        backgroundColor: '#D97706', // yellow-600
      },
    },
    error: {
      backgroundColor: '#EF4444', // red-500
      '&:hover': {
        backgroundColor: '#DC2626', // red-600
      },
    },
  };

  return {
    padding: `${theme.spacing(2)} ${theme.spacing(4)}`,
    color: 'white',
    border: 'none',
    borderRadius: '12px',
    fontSize: '0.875rem', // 14px
    fontWeight: 500,
    cursor: 'pointer',
    transition: 'background-color 150ms cubic-bezier(0.4, 0, 0.2, 1)',
    whiteSpace: 'nowrap',
    ...buttonStyles[variant],
    [theme.breakpoints.down('sm')]: {
      width: '100%',
    },
  };
});

/**
 * 閉じるボタン
 */
const CloseButton = styled('button')(({ theme }) => ({
  padding: theme.spacing(1),
  backgroundColor: 'transparent',
  border: 'none',
  borderRadius: '8px',
  cursor: 'pointer',
  color: '#6B7280', // neutral-500
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  transition: 'all 150ms cubic-bezier(0.4, 0, 0.2, 1)',
  '&:hover': {
    backgroundColor: 'rgba(0, 0, 0, 0.05)',
    color: '#374151', // neutral-700
  },
}));
