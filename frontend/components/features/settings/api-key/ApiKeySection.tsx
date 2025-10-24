'use client';

/**
 * APIキーセクション（Client Component）
 * Empty State / Registered State の切り替え、APIキー管理
 */

import LockIcon from '@mui/icons-material/Lock';
import {
  AlertTitle,
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  Link,
  styled,
  Typography,
} from '@mui/material';
import { useState } from 'react';
import { Alert } from '@/components/ui/Alert';
import ApiKeyDisplay from './ApiKeyDisplay';
import ApiKeyForm from './ApiKeyForm';

interface ApiKeySectionProps {
  isRegistered: boolean;
  maskedKey?: string;
  onRegister?: (apiKey: string) => Promise<void>;
  onUpdate?: (apiKey: string) => Promise<void>;
  onDelete?: () => Promise<void>;
}

const ApiKeySection = ({
  isRegistered,
  maskedKey,
  onRegister,
  onUpdate,
  onDelete,
}: ApiKeySectionProps) => {
  const [isEditing, setIsEditing] = useState(false);
  const [showForm, setShowForm] = useState(!isRegistered);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);

  const handleEdit = () => {
    setIsEditing(true);
    setShowForm(true);
  };

  // 削除ダイアログを開く
  const handleDeleteClick = () => {
    setIsDeleteDialogOpen(true);
  };

  // 削除確認ハンドラ
  const handleDeleteConfirm = async () => {
    if (!onDelete) return;

    setIsDeleteDialogOpen(false);

    try {
      console.log('[API KEY DELETE] Starting deletion...');
      await onDelete();
      console.log('[API KEY DELETE] Deletion successful');
      setShowForm(true);
      setIsEditing(false);
    } catch (error) {
      console.error('[API KEY DELETE ERROR]', error);
      alert('APIキーの削除に失敗しました。もう一度お試しください。');
    }
  };

  // 削除キャンセルハンドラ
  const handleDeleteCancel = () => {
    setIsDeleteDialogOpen(false);
  };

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

      <SecurityAlertWrapper>
        <Alert severity="info" icon={<LockIcon />}>
          <Box>
            <StyledAlertTitle>APIキーの安全な管理</StyledAlertTitle>
            <Typography variant="body2">
              入力されたAPIキーはGoogle Cloud
              KMSで暗号化され、安全に保存されます。平文で保存されることはありません。
            </Typography>
          </Box>
        </Alert>
      </SecurityAlertWrapper>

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
            onDelete={handleDeleteClick}
            lastUpdated="2024年12月10日 15:30"
          />
        </RegisteredKeyWrapper>
      )}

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

      {/* 削除確認ダイアログ */}
      <Dialog
        open={isDeleteDialogOpen}
        onClose={handleDeleteCancel}
        aria-labelledby="delete-dialog-title"
        aria-describedby="delete-dialog-description"
      >
        <DialogTitle id="delete-dialog-title">APIキーの削除</DialogTitle>
        <DialogContent>
          <DialogContentText id="delete-dialog-description">
            登録されているAPIキーを削除してもよろしいですか？
            <br />
            削除するとGPT-4oを使用できなくなります。
            <br />
            この操作は取り消せません。
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleDeleteCancel} color="inherit">
            キャンセル
          </Button>
          <Button
            onClick={handleDeleteConfirm}
            color="error"
            variant="contained"
            autoFocus
          >
            削除する
          </Button>
        </DialogActions>
      </Dialog>
    </SectionContainer>
  );
};

export default ApiKeySection;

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

const EmptyStateContainer = styled(Box)(({ theme }) => ({
  padding: theme.spacing(4),
  textAlign: 'center',
  backgroundColor: theme.palette.grey[50],
  border: `2px dashed ${theme.palette.grey[300]}`,
  borderRadius: theme.spacing(1.5),
  marginBottom: theme.spacing(4),
  [theme.breakpoints.down('sm')]: {
    padding: theme.spacing(2), // モバイル: 32px → 16px
    marginBottom: theme.spacing(2), // モバイル: 32px → 16px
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

const SecurityAlertWrapper = styled(Box)(({ theme }) => ({
  marginBottom: theme.spacing(4),
  [theme.breakpoints.down('sm')]: {
    marginBottom: theme.spacing(2), // モバイル: 32px → 16px
  },
}));

const EmptyStateIcon = styled(Box)(({ theme }) => ({
  ...theme.typography.h1, // theme.typographyを使用（48px）
  marginBottom: theme.spacing(3),
  opacity: 0.5,
}));

const EmptyStateTitle = styled(Typography)(({ theme }) => ({
  ...theme.typography.h6, // theme.typographyを使用（16px、fontWeight: 600）
  marginBottom: theme.spacing(1),
})) as typeof Typography;

const EmptyStateDescription = styled(Typography)(({ theme }) => ({
  ...theme.typography.body2, // theme.typographyを使用（14px）
  color: theme.palette.grey[600],
})) as typeof Typography;

const RegisteredKeyWrapper = styled(Box)(({ theme }) => ({
  marginBottom: theme.spacing(4),
  [theme.breakpoints.down('sm')]: {
    marginBottom: theme.spacing(2), // モバイル: 32px → 16px
  },
}));

const RegisteredKeyLabel = styled(Box)(({ theme }) => ({
  fontWeight: 500,
  marginBottom: theme.spacing(2),
  display: 'flex',
  alignItems: 'center',
  gap: theme.spacing(2),
}));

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
    ...theme.typography.caption, // theme.typographyを使用（12px）
    fontWeight: 500,
    ...(color && colorMap[color as keyof typeof colorMap]),
  };
});

const FormWrapper = styled(Box)({});

const FormLabel = styled(Box)(({ theme }) => ({
  fontWeight: 500,
  marginBottom: theme.spacing(2),
  display: 'flex',
  alignItems: 'center',
  gap: theme.spacing(2),
}));

const StyledAlertTitle = styled(AlertTitle)(({ theme }) => ({
  fontWeight: 600,
})) as typeof AlertTitle;

const StyledLink = styled(Link)(({ theme }) => ({
  color: theme.palette.primary[600],
  textDecoration: 'underline',
}));
