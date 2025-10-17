/**
 * 汎用Cardコンポーネント
 * 設定ページセクション用の統一デザインカード
 */

import { Box, type BoxProps } from '@mui/material';
import { styled } from '@mui/material/styles';

/**
 * ベースカードスタイル
 * デザイントークン準拠、レスポンシブ対応
 */
const StyledCard = styled(Box)(({ theme }) => ({
  backgroundColor: 'white',
  borderRadius: theme.spacing(2), // 16px
  padding: theme.spacing(6), // 48px
  boxShadow: '0 1px 3px 0 rgba(59, 130, 246, 0.1)',
  marginBottom: theme.spacing(6), // 48px
  [theme.breakpoints.down('sm')]: {
    padding: theme.spacing(3), // 24px（モバイル）
    marginBottom: theme.spacing(3), // 24px
  },
}));

/**
 * 汎用Cardコンポーネント
 *
 * @example
 * <Card>
 *   <Typography variant="h3">プロフィール</Typography>
 *   <Typography variant="body2">ユーザー情報を管理します</Typography>
 * </Card>
 */
export const Card = (props: BoxProps) => {
  return <StyledCard {...props} />;
};
