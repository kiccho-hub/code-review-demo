'use client';

import { Box } from '@mui/material';
import { styled, type Theme } from '@mui/material/styles';
import Link from 'next/link';
import { EyeIcon, UserIcon } from '@/components/ui/icon';
import { ROUTES } from '@/lib/constants';

// メインコンポーネント
export const CTAButtons = () => {
  return (
    <ButtonGroup>
      <Link href={ROUTES.LOGIN} style={{ textDecoration: 'none' }}>
        <PrimaryButton>
          <UserIcon />
          ログインして全機能を使う
        </PrimaryButton>
      </Link>

      <Link href={ROUTES.NEW} style={{ textDecoration: 'none' }}>
        <SecondaryButton>
          <EyeIcon />
          ゲストで試す
        </SecondaryButton>
      </Link>
    </ButtonGroup>
  );
};

// Styled Components
const ButtonGroup = styled(Box)(({ theme }) => ({
  display: 'flex',
  gap: '16px',
  justifyContent: 'center',
  flexWrap: 'wrap',
  flexDirection: 'row',
  [theme.breakpoints.down('sm')]: {
    flexDirection: 'column',
    width: '100%',
    maxWidth: '400px',
    margin: '0 auto',
  },
}));

const buttonBaseStyles = (theme: Theme) => ({
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: '8px',
  padding: '16px 32px',
  borderRadius: '16px',
  fontSize: '18px',
  fontWeight: 500,
  cursor: 'pointer',
  transition: 'all 0.3s ease',
  textTransform: 'none' as const,
  border: 'none',
  [theme.breakpoints.down('sm')]: {
    width: '100%',
    fontSize: '16px',
    padding: '12px 24px',
  },
});

const PrimaryButton = styled('button')(({ theme }) => ({
  ...buttonBaseStyles(theme),
  background: 'linear-gradient(135deg, #3B82F6 0%, #8B5CF6 100%)',
  color: 'white',
  fontWeight: 600,
  boxShadow: '0 4px 12px rgba(59, 130, 246, 0.3)',
  '&:hover': {
    background: 'linear-gradient(135deg, #2563EB 0%, #7C3AED 100%)',
    transform: 'translateY(-2px)',
    boxShadow: '0 8px 20px rgba(59, 130, 246, 0.4)',
  },
}));

const SecondaryButton = styled('button')(({ theme }) => ({
  ...buttonBaseStyles(theme),
  background: 'white',
  color: '#3B82F6',
  border: '1px solid #3B82F6',
  boxShadow: 'none',
  '&:hover': {
    background: '#DBEAFE',
    transform: 'translateY(-2px)',
    boxShadow: '0 8px 20px rgba(59, 130, 246, 0.25)',
  },
}));
