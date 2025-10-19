/**
 * 汎用Buttonコンポーネント
 * ページ横断的に使用する統一デザインのボタン
 */

import {
  type ButtonProps,
  CircularProgress,
  Button as MuiButton,
} from '@mui/material';
import { styled } from '@mui/material/styles';

/**
 * ベースボタンスタイル
 * デザイントークン準拠、レスポンシブ対応
 */
const StyledButton = styled(MuiButton)(({ theme }) => ({
  padding: theme.spacing(1.5, 3), // 12px 24px
  borderRadius: theme.spacing(1), // 8px
  fontWeight: 500, // MUIテーマのtypography設定を継承するため、fontWeightのみ上書き
  textTransform: 'none', // 大文字変換無効
  transition: 'all 150ms cubic-bezier(0.4, 0, 0.2, 1)',
  [theme.breakpoints.down('sm')]: {
    padding: theme.spacing(1, 2), // 8px 16px（モバイル）
  },
}));

interface CustomButtonProps extends ButtonProps {
  loading?: boolean;
}

/**
 * 汎用Buttonコンポーネント
 *
 * @example
 * // Primary Button
 * <Button variant="contained" color="primary">保存</Button>
 *
 * // Outlined Button
 * <Button variant="outlined" color="primary">キャンセル</Button>
 *
 * // Loading Button
 * <Button variant="contained" color="primary" loading>処理中...</Button>
 *
 * // Error Button
 * <Button variant="contained" color="error">削除</Button>
 */
export const Button = ({
  loading,
  children,
  disabled,
  ...props
}: CustomButtonProps) => {
  return (
    <StyledButton disabled={disabled || loading} {...props}>
      {loading ? <CircularProgress size={20} color="inherit" /> : children}
    </StyledButton>
  );
};
