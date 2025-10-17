'use client';

/**
 * APIキー表示コンポーネント（Client Component）
 * マスク表示、表示/非表示トグル、編集・削除ボタン
 */

import DeleteIcon from '@mui/icons-material/Delete';
import EditIcon from '@mui/icons-material/Edit';
import VisibilityIcon from '@mui/icons-material/Visibility';
import VisibilityOffIcon from '@mui/icons-material/VisibilityOff';
import { Box, IconButton, styled, Typography } from '@mui/material';
import { useState } from 'react';

interface ApiKeyDisplayProps {
  maskedKey: string;
  fullKey?: string;
  onEdit: () => void;
  onDelete: () => void;
  lastUpdated?: string;
}

export const ApiKeyDisplay = ({
  maskedKey,
  fullKey,
  onEdit,
  onDelete,
  lastUpdated,
}: ApiKeyDisplayProps) => {
  const [showKey, setShowKey] = useState(false);

  return (
    <Box>
      <KeyDisplayContainer>
        <KeyText>{showKey && fullKey ? fullKey : maskedKey}</KeyText>
        <ButtonGroup>
          {/* 表示/非表示トグル */}
          <StyledIconButton
            onClick={() => setShowKey(!showKey)}
            title="表示/非表示"
          >
            {showKey ? (
              <StyledIcon as={VisibilityOffIcon} />
            ) : (
              <StyledIcon as={VisibilityIcon} />
            )}
          </StyledIconButton>
          {/* 編集ボタン */}
          <StyledIconButton onClick={onEdit} title="編集">
            <StyledIcon as={EditIcon} />
          </StyledIconButton>
          {/* 削除ボタン */}
          <DangerIconButton onClick={onDelete} title="削除">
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

// Styled Components（メインコンポーネントの下に配置）

// APIキー表示コンテナ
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

// APIキーテキスト（モノスペースフォント）
const KeyText = styled(Typography)(({ theme }) => ({
  flex: 1,
  fontFamily: theme.typography.fontFamilyMono,
  fontSize: '0.875rem',
  color: theme.palette.grey[700],
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
}));

// ボタングループ
const ButtonGroup = styled(Box)(({ theme }) => ({
  display: 'flex',
  gap: theme.spacing(2),
}));

// アイコンボタンのスタイル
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

// 削除ボタン用（danger）
const DangerIconButton = styled(StyledIconButton)(({ theme }) => ({
  '&:hover': {
    backgroundColor: theme.palette.grey[50],
    borderColor: theme.palette.error[400],
    color: theme.palette.error[600],
  },
}));

// アイコンのサイズ統一
const StyledIcon = styled(Box)({
  width: 20,
  height: 20,
});

// 最終更新テキスト
const LastUpdatedText = styled(Typography)(({ theme }) => ({
  fontSize: '0.875rem',
  color: theme.palette.grey[500],
  lineHeight: 1.625,
})) as typeof Typography;
