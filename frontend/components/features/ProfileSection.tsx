/**
 * プロフィールセクション（Server Component）
 * Googleプロフィール情報を読み取り専用で表示
 */

import { Avatar, Box, styled, TextField, Typography } from '@mui/material';

// セクションコンテナ
const SectionContainer = styled(Box)(({ theme }) => ({
  backgroundColor: 'white',
  borderRadius: theme.spacing(2), // --radius-xl
  padding: theme.spacing(6),
  boxShadow: '0 1px 3px 0 rgba(59, 130, 246, 0.1)', // --shadow-sm
  marginBottom: theme.spacing(6),
  [theme.breakpoints.down('sm')]: {
    padding: `${theme.spacing(3)} ${theme.spacing(2)}`,
  },
}));

// セクションヘッダー
const SectionHeader = styled(Box)(({ theme }) => ({
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'flex-start',
  marginBottom: theme.spacing(5),
  paddingBottom: theme.spacing(4),
  borderBottom: `1px solid ${theme.palette.grey[200]}`,
}));

// プロフィール画像セクション
const ProfileImageSection = styled(Box)(({ theme }) => ({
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

// プロフィール画像（アバター）
const ProfileAvatar = styled(Avatar)(({ theme }) => ({
  width: 56,
  height: 56,
  borderRadius: 8,
  fontSize: '48px',
  fontWeight: 700,
  background: 'linear-gradient(135deg, #3B82F6, #8B5CF6)',
  boxShadow: '0 10px 15px -3px rgba(59, 130, 246, 0.1)', // --shadow-lg
}));

// ヘルプテキスト
const HelpText = styled(Typography)(({ theme }) => ({
  fontSize: '0.875rem', // --font-size-sm
  color: theme.palette.grey[500],
  marginTop: theme.spacing(2),
  lineHeight: 1.625,
}));

// セクションタイトル
const SectionTitle = styled(Typography)(({ theme }) => ({
  fontSize: '1.5rem', // 24px（--font-size-2xl）
  fontWeight: 700,
  marginBottom: theme.spacing(2), // 16px
})) as typeof Typography;

// セクション説明文
const SectionDescription = styled(Typography)(({ theme }) => ({
  fontSize: '0.875rem',
  color: theme.palette.grey[600],
  lineHeight: 1.625,
})) as typeof Typography;

// フィールドラッパー
const FieldWrapper = styled(Box)(({ theme }) => ({
  marginBottom: theme.spacing(3),
  '&:last-child': {
    marginBottom: 0,
  },
}));

// フィールドラベル
const FieldLabel = styled(Typography)(({ theme }) => ({
  fontWeight: 500,
  marginBottom: theme.spacing(2),
  display: 'flex',
  alignItems: 'center',
  gap: theme.spacing(2),
})) as typeof Typography;

// スタイル付きTextField
const StyledTextField = styled(TextField)(({ theme }) => ({
  '& .MuiInputBase-root': {
    backgroundColor: theme.palette.grey[100],
    cursor: 'not-allowed',
  },
}));

interface ProfileSectionProps {
  user: {
    name?: string | null;
    email?: string | null;
    image?: string | null;
  };
}

export const ProfileSection = ({ user }: ProfileSectionProps) => {
  // プロフィール画像がない場合のイニシャル生成
  const getInitials = (name?: string | null): string => {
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

      {/* 名前フィールド */}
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

      {/* メールアドレスフィールド */}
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
