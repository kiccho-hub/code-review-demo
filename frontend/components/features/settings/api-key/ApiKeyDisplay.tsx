'use client';

/**
 * APIキー表示コンポーネント（Client Component）
 * マスク表示、編集・削除ボタン
 */

import DeleteIcon from '@mui/icons-material/Delete';
import EditIcon from '@mui/icons-material/Edit';
import { Box, IconButton, styled, Typography } from '@mui/material';

interface ApiKeyDisplayProps {
  maskedKey: string;
  isOnline?: boolean;
  onEdit: () => void;
  onDelete: () => void;
  lastUpdated?: string;
}

const ApiKeyDisplay = ({
  maskedKey,
  isOnline = true,
  onEdit,
  onDelete,
  lastUpdated,
}: ApiKeyDisplayProps) => {
  return (
    <Box>
      <KeyDisplayContainer>
        {/* マスク表示のみ（常にマスク） */}
        <KeyText>{maskedKey}</KeyText>
        <ButtonGroup>
          {/* 編集ボタン */}
          <StyledIconButton
            onClick={onEdit}
            title={isOnline ? '編集' : 'オフライン時は編集できません'}
            disabled={!isOnline}
          >
            <StyledIcon as={EditIcon} />
          </StyledIconButton>
          {/* 削除ボタン */}
          <DangerIconButton
            onClick={onDelete}
            title={isOnline ? '削除' : 'オフライン時は削除できません'}
            disabled={!isOnline}
          >
            <StyledIcon as={DeleteIcon} />
          </DangerIconButton>
        </ButtonGroup>
      </KeyDisplayContainer>
      {lastUpdated && (
        <LastUpdatedText variant="body2">
          最終更新: {lastUpdated}
        </LastUpdatedText>
      )}
    </Box>
  );
};

export default ApiKeyDisplay;

// Styled Components

const KeyDisplayContainer = styled(Box)(({ theme }) => ({
  display: 'flex',
  alignItems: 'center',
  gap: theme.spacing(3),
  padding: theme.spacing(4),
  backgroundColor: theme.palette.grey[50],
  border: `1px solid ${theme.palette.grey[300]}`,
  borderRadius: theme.spacing(1), // --radius-md
  marginBottom: theme.spacing(4),
}));

const KeyText = styled(Typography)(({ theme }) => ({
  flex: 1,
  fontFamily: theme.typography.fontFamilyMono,
  ...theme.typography.body2, // theme.typographyを使用（14px）
  color: theme.palette.grey[700],
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
}));

const ButtonGroup = styled(Box)(({ theme }) => ({
  display: 'flex',
  gap: theme.spacing(2),
}));

const StyledIconButton = styled(IconButton)(({ theme }) => ({
  width: 36,
  height: 36,
  backgroundColor: 'white',
  border: `1px solid ${theme.palette.grey[300]}`,
  borderRadius: theme.spacing(1),
  color: theme.palette.grey[600],
  transition: 'all 150ms cubic-bezier(0.4, 0, 0.2, 1)',
  '&:hover': {
    backgroundColor: theme.palette.grey[50],
    borderColor: theme.palette.primary[400],
    color: theme.palette.primary[600],
  },
}));

const DangerIconButton = styled(StyledIconButton)(({ theme }) => ({
  '&:hover': {
    backgroundColor: theme.palette.grey[50],
    borderColor: theme.palette.error[400],
    color: theme.palette.error[600],
  },
}));

const StyledIcon = styled(Box)({
  width: 20,
  height: 20,
});

const LastUpdatedText = styled(Typography)(({ theme }) => ({
  ...theme.typography.body2, // theme.typographyを使用（14px）
  color: theme.palette.grey[500],
})) as typeof Typography;
