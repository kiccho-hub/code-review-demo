/**
 * プロフィールセクション（Server Component）
 * Googleプロフィール情報を読み取り専用で表示
 */

import { Avatar, Box, styled, TextField, Typography } from '@mui/material';

interface ProfileSectionProps {
  user: {
    name?: string | null;
    email?: string | null;
    image?: string | null;
  };
}

const ProfileSection = ({ user }: ProfileSectionProps) => {
  const _getInitials = (name?: string | null): string => {
    if (!name) return '?';
    const parts = name.split(' ');
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    }
    return name.substring(0, 2).toUpperCase();
  };

  return (
    <SectionContainer id="profile">
      <SectionHeader>
        <Box>
          <SectionTitle>プロフィール</SectionTitle>
          <SectionDescription>
            Google認証で取得した基本情報が表示されます
          </SectionDescription>
        </Box>
      </SectionHeader>

      <FieldWrapper>
        <FieldLabel>名前</FieldLabel>
        <StyledTextField
          fullWidth
          value={user.name || ''}
          disabled
          variant="outlined"
        />
        <HelpText>※ Googleアカウントから自動取得（編集不可）</HelpText>
      </FieldWrapper>

      <FieldWrapper>
        <FieldLabel>メールアドレス</FieldLabel>
        <StyledTextField
          fullWidth
          type="email"
          value={user.email || ''}
          disabled
          variant="outlined"
        />
        <HelpText>※ Googleアカウントから自動取得（編集不可）</HelpText>
      </FieldWrapper>
    </SectionContainer>
  );
};

export default ProfileSection;

const SectionContainer = styled(Box)(({ theme }) => ({
  backgroundColor: 'white',
  borderRadius: theme.spacing(2),
  padding: theme.spacing(6),
  boxShadow: '0 1px 3px 0 rgba(59, 130, 246, 0.1)',
  marginBottom: theme.spacing(6),
  [theme.breakpoints.down('sm')]: {
    padding: `${theme.spacing(3)} ${theme.spacing(2)}`, // 24px 16px
    marginBottom: theme.spacing(3), // モバイル: 48px → 24px
  },
}));

const SectionHeader = styled(Box)(({ theme }) => ({
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'flex-start',
  marginBottom: theme.spacing(5),
  paddingBottom: theme.spacing(4),
  borderBottom: `1px solid ${theme.palette.grey[200]}`,
  [theme.breakpoints.down('sm')]: {
    marginBottom: theme.spacing(3), // モバイル: 40px → 24px
    paddingBottom: theme.spacing(2), // モバイル: 32px → 16px
  },
}));

const _ProfileImageSection = styled(Box)(({ theme }) => ({
  display: 'flex',
  alignItems: 'flex-start',
  gap: theme.spacing(3),
  marginBottom: theme.spacing(3),
  [theme.breakpoints.down('sm')]: {
    flexDirection: 'column',
    alignItems: 'center',
    textAlign: 'center',
  },
}));

const _ProfileAvatar = styled(Avatar)(({ theme }) => ({
  width: 56,
  height: 56,
  borderRadius: 8,
  ...theme.typography.h1, // theme.typographyを使用（48px、fontWeight: 700）
  background: 'linear-gradient(135deg, #3B82F6, #8B5CF6)',
  boxShadow: '0 10px 15px -3px rgba(59, 130, 246, 0.1)',
}));

const HelpText = styled(Typography)(({ theme }) => ({
  ...theme.typography.body2, // theme.typographyを使用（14px）
  color: theme.palette.grey[500],
  marginTop: theme.spacing(2),
  [theme.breakpoints.down('sm')]: {
    marginTop: theme.spacing(1), // モバイル: 16px → 8px
  },
}));

const SectionTitle = styled(Typography)(({ theme }) => ({
  ...theme.typography.h3, // theme.typographyを使用（30px、fontWeight: 700）
  marginBottom: theme.spacing(2),
})) as typeof Typography;

const SectionDescription = styled(Typography)(({ theme }) => ({
  ...theme.typography.body2, // theme.typographyを使用（14px）
  color: theme.palette.grey[600],
})) as typeof Typography;

const FieldWrapper = styled(Box)(({ theme }) => ({
  marginBottom: theme.spacing(3),
  '&:last-child': {
    marginBottom: 0,
  },
  [theme.breakpoints.down('sm')]: {
    marginBottom: theme.spacing(2), // モバイル: 24px → 16px
  },
}));

const FieldLabel = styled(Typography)(({ theme }) => ({
  fontWeight: 500,
  marginBottom: theme.spacing(2),
  display: 'flex',
  alignItems: 'center',
  gap: theme.spacing(2),
})) as typeof Typography;

const StyledTextField = styled(TextField)(({ theme }) => ({
  '& .MuiInputBase-root': {
    backgroundColor: theme.palette.grey[100],
    cursor: 'not-allowed',
  },
}));
