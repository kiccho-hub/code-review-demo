/**
 * 汎用Alertコンポーネント
 * Success/Error/Warning/Info の統一デザインアラート
 */

import { type AlertProps, Alert as MuiAlert } from '@mui/material';
import { styled } from '@mui/material/styles';

/**
 * ベースアラートスタイル
 * デザイントークン準拠、レスポンシブ対応
 */
const StyledAlert = styled(MuiAlert)(({ theme }) => ({
  borderRadius: theme.spacing(1.5), // 12px
  padding: theme.spacing(2), // 16px
  ...theme.typography.body1, // theme.typographyを使用（16px）
  [theme.breakpoints.down('sm')]: {
    padding: theme.spacing(1.5), // 12px（モバイル）
  },
}));

/**
 * 汎用Alertコンポーネント
 *
 * @example
 * // Success Alert
 * <Alert severity="success">APIキーを登録しました</Alert>
 *
 * // Error Alert
 * <Alert severity="error">登録に失敗しました</Alert>
 *
 * // Warning Alert
 * <Alert severity="warning">この操作は取り消せません</Alert>
 *
 * // Info Alert
 * <Alert severity="info">APIキーが登録されていません</Alert>
 */
export const Alert = (props: AlertProps) => {
  return <StyledAlert {...props} />;
};
