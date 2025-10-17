'use client';

/**
 * APIキーセクション（Client Component）
 * Empty State / Registered State の切り替え、APIキー管理
 */

import { Alert } from '@/components/ui/Alert';
import LockIcon from '@mui/icons-material/Lock';
import { AlertTitle, Box, Chip, Link, styled, Typography } from '@mui/material';
import { useState } from 'react';
import { ApiKeyDisplay } from './ApiKeyDisplay';
import { ApiKeyForm } from './ApiKeyForm';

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

// Empty State コンテナ
const EmptyStateContainer = styled(Box)(({ theme }) => ({
  padding: theme.spacing(4),
  textAlign: 'center',
  backgroundColor: theme.palette.grey[50],
  border: `2px dashed ${theme.palette.grey[300]}`,
  borderRadius: theme.spacing(1.5), // --radius-lg
  marginBottom: theme.spacing(4),
}));

// Styled Components（メインコンポーネントの下に配置）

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

// セキュリティアラートラッパー
const SecurityAlertWrapper = styled(Box)(({ theme }) => ({
  marginBottom: theme.spacing(4),
}));

// Empty Stateアイコン
const EmptyStateIcon = styled(Box)(({ theme }) => ({
  fontSize: '48px',
  marginBottom: theme.spacing(3),
  opacity: 0.5,
}));

// Empty Stateタイトル
const EmptyStateTitle = styled(Typography)(({ theme }) => ({
  fontWeight: 600,
  marginBottom: theme.spacing(1),
})) as typeof Typography;

// Empty State説明文
const EmptyStateDescription = styled(Typography)(({ theme }) => ({
  fontSize: '0.875rem',
  color: theme.palette.grey[600],
  lineHeight: 1.625,
})) as typeof Typography;

// 登録済みキーラッパー
const RegisteredKeyWrapper = styled(Box)(({ theme }) => ({
  marginBottom: theme.spacing(4),
}));

// 登録済みキーラベル
const RegisteredKeyLabel = styled(Typography)(({ theme }) => ({
  fontWeight: 500,
  marginBottom: theme.spacing(2),
  display: 'flex',
  alignItems: 'center',
  gap: theme.spacing(2),
})) as typeof Typography;

// スタイル付きChip
const StyledChip = styled(Chip)(({ theme, color }) => {
  const colorMap = {
    success: {
      backgroundColor: theme.palette.success[100],
      color: theme.palette.success[700],
    },
    warning: {
      backgroundColor: theme.palette.warning[100],
      color: theme.palette.warning[700],
    },
  };

  return {
    fontWeight: 500,
    fontSize: '0.75rem',
    ...(color && colorMap[color as keyof typeof colorMap]),
  };
});

// フォームラッパー
const FormWrapper = styled(Box)({});

// フォームラベル
const FormLabel = styled(Typography)(({ theme }) => ({
  fontWeight: 500,
  marginBottom: theme.spacing(2),
  display: 'flex',
  alignItems: 'center',
  gap: theme.spacing(2),
})) as typeof Typography;

// Styled AlertTitle
const StyledAlertTitle = styled(AlertTitle)(({ theme }) => ({
  fontWeight: 600,
})) as typeof AlertTitle;

// Styled Link
const StyledLink = styled(Link)(({ theme }) => ({
  color: theme.palette.primary[600],
  textDecoration: 'underline',
}));

interface ApiKeySectionProps {
  isRegistered: boolean;
  maskedKey?: string;
  onRegister?: (apiKey: string) => Promise<void>;
  onUpdate?: (apiKey: string) => Promise<void>;
  onDelete?: () => Promise<void>;
}

export const ApiKeySection = ({
  isRegistered,
  maskedKey,
  onRegister,
  onUpdate,
  onDelete,
}: ApiKeySectionProps) => {
  const [isEditing, setIsEditing] = useState(false);
  const [showForm, setShowForm] = useState(!isRegistered);

  // 編集ボタンクリック時
  const handleEdit = () => {
    setIsEditing(true);
    setShowForm(true);
  };

  // 削除ボタンクリック時
  const handleDelete = async () => {
    if (!onDelete) return;

    if (
      window.confirm(
        'APIキーを削除してもよろしいですか？\nGPT-4oを使用できなくなります。'
      )
    ) {
      try {
        await onDelete();
        setShowForm(true);
        setIsEditing(false);
      } catch (error) {
        console.error('APIキー削除エラー:', error);
        alert('APIキーの削除に失敗しました。もう一度お試しください。');
      }
    }
  };

  // フォーム送信時
  const handleSubmit = async (apiKey: string) => {
    try {
      if (isEditing && onUpdate) {
        await onUpdate(apiKey);
      } else if (onRegister) {
        await onRegister(apiKey);
      }
      setShowForm(false);
      setIsEditing(false);
    } catch (error) {
      console.error('APIキー保存エラー:', error);
      throw error;
    }
  };

  // キャンセル時
  const handleCancel = () => {
    setShowForm(!isRegistered);
    setIsEditing(false);
  };

  return (
    <SectionContainer id="api-keys">
      <SectionHeader>
        <Box>
          <SectionTitle>OpenAI APIキー</SectionTitle>
          <SectionDescription>
            GPT-4oを使用するにはOpenAI APIキーが必要です
          </SectionDescription>
        </Box>
      </SectionHeader>

      {/* セキュリティアラート */}
      <SecurityAlertWrapper>
        <Alert severity="info" icon={<LockIcon />}>
          <StyledAlertTitle>APIキーの安全な管理</StyledAlertTitle>
          入力されたAPIキーはGoogle Cloud
          KMSで暗号化され、安全に保存されます。平文で保存されることはありません。
        </Alert>
      </SecurityAlertWrapper>

      {/* 未登録状態: Empty State */}
      {!isRegistered && !isEditing && (
        <EmptyStateContainer>
          <EmptyStateIcon>🔑</EmptyStateIcon>
          <EmptyStateTitle>APIキーが未登録です</EmptyStateTitle>
          <EmptyStateDescription>
            GPT-4oを使用するには、OpenAI APIキーを登録してください。
            <br />
            <StyledLink
              href="https://platform.openai.com/api-keys"
              target="_blank"
              rel="noopener noreferrer"
            >
              OpenAI Platform
            </StyledLink>
            でAPIキーを取得できます。
          </EmptyStateDescription>
        </EmptyStateContainer>
      )}

      {/* 登録済み状態: APIキー表示 */}
      {isRegistered && !isEditing && maskedKey && (
        <RegisteredKeyWrapper>
          <RegisteredKeyLabel>
            登録済みAPIキー
            <StyledChip
              label="登録済み"
              size="small"
              color="success"
              variant="filled"
            />
          </RegisteredKeyLabel>
          <ApiKeyDisplay
            maskedKey={maskedKey}
            onEdit={handleEdit}
            onDelete={handleDelete}
            lastUpdated="2024年12月10日 15:30"
          />
        </RegisteredKeyWrapper>
      )}

      {/* APIキーフォーム */}
      {showForm && (
        <FormWrapper>
          <FormLabel>
            {isEditing ? '新しいAPIキー' : 'APIキーを登録'}
            {isEditing && (
              <StyledChip
                label="更新"
                size="small"
                color="warning"
                variant="filled"
              />
            )}
          </FormLabel>
          <ApiKeyForm onSubmit={handleSubmit} onCancel={handleCancel} />
        </FormWrapper>
      )}
    </SectionContainer>
  );
};
