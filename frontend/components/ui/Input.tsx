'use client';

/**
 * カスタムInputコンポーネント
 * Material-UI TextFieldをベースに、プロジェクト固有のスタイルを適用
 */

import { TextField, type TextFieldProps } from '@mui/material';
import { styled } from '@mui/material/styles';

const StyledTextField = styled(TextField)(({ theme }) => ({
  '& .MuiOutlinedInput-root': {
    borderRadius: theme.spacing(1),
    transition: 'all 200ms cubic-bezier(0.4, 0, 0.2, 1)',
    '&:hover': {
      boxShadow: '0 0 0 2px rgba(59, 130, 246, 0.1)',
    },
    '&.Mui-focused': {
      boxShadow: '0 0 0 2px rgba(59, 130, 246, 0.2)',
    },
  },
}));

export const Input = (props: TextFieldProps) => {
  return <StyledTextField variant="outlined" fullWidth {...props} />;
};
