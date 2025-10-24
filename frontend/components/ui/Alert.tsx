import { type AlertProps, Alert as MuiAlert } from '@mui/material';
import { styled } from '@mui/material/styles';

const StyledAlert = styled(MuiAlert)(({ theme }) => ({
  borderRadius: theme.spacing(1.5),
  padding: theme.spacing(2),
  ...theme.typography.body1,
  [theme.breakpoints.down('sm')]: {
    padding: theme.spacing(1.5),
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
