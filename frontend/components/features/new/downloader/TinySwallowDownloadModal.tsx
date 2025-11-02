'use client';

import {
  Box,
  Dialog,
  DialogContent,
  DialogTitle,
  LinearProgress,
  styled,
  Typography,
} from '@mui/material';

interface TinySwallowDownloadModalProps {
  open: boolean;
  downloadProgress: number;
  downloadStatusText: string;
}

/**
 * TinySwallowモデルダウンロード進捗Modalコンポーネント
 * ダウンロード中は他の操作をブロックする
 */
const TinySwallowDownloadModal = ({
  open,
  downloadProgress,
  downloadStatusText,
}: TinySwallowDownloadModalProps) => {
  return (
    <StyledDialog
      open={open}
      disableEscapeKeyDown
      onClose={() => {
        // ダウンロード中は閉じられない
      }}
    >
      <DialogTitle>
        <TitleBox>
          <BirdIcon>🐦</BirdIcon>
          <Typography variant="h6" color="primary">
            TinySwallowモデル準備中
          </Typography>
        </TitleBox>
      </DialogTitle>

      <DialogContent>
        <ContentBox>
          {/* 状態テキスト */}
          <StatusText variant="body2" color="text.secondary">
            {downloadStatusText || 'モデルを処理中...'}
          </StatusText>

          {/* プログレスバー */}
          <ProgressBox>
            <LinearProgress
              variant="determinate"
              value={downloadProgress}
              sx={{
                height: 8,
                borderRadius: 4,
                backgroundColor: 'rgba(59, 130, 246, 0.1)',
                '& .MuiLinearProgress-bar': {
                  borderRadius: 4,
                  background:
                    'linear-gradient(90deg, #3B82F6 0%, #8B5CF6 100%)',
                },
              }}
            />
            <ProgressText variant="body2" color="primary">
              {Math.round(downloadProgress)}%
            </ProgressText>
          </ProgressBox>

          {/* 補足情報 */}
          <InfoText variant="caption" color="text.secondary">
            この処理が完了するまでお待ちください
          </InfoText>
        </ContentBox>
      </DialogContent>
    </StyledDialog>
  );
};

export default TinySwallowDownloadModal;

// Styled Components

const StyledDialog = styled(Dialog)(({ theme }) => ({
  '& .MuiDialog-paper': {
    minWidth: 400,
    borderRadius: theme.spacing(2),
    [theme.breakpoints.down('sm')]: {
      minWidth: 'auto',
      margin: theme.spacing(2),
      maxWidth: `calc(100% - ${theme.spacing(4)})`,
    },
  },
}));

const TitleBox = styled(Box)(({ theme }) => ({
  display: 'flex',
  alignItems: 'center',
  gap: theme.spacing(1.5),
}));

const BirdIcon = styled('span')(({ theme }) => ({
  ...theme.typography.h4,
  [theme.breakpoints.down('sm')]: {
    ...theme.typography.body1,
  },
}));

const ContentBox = styled(Box)(({ theme }) => ({
  display: 'flex',
  flexDirection: 'column',
  gap: theme.spacing(2),
  paddingTop: theme.spacing(1),
}));

const StatusText = styled(Typography)(({ theme }) => ({
  ...theme.typography.body2,
  lineHeight: 1.5,
})) as typeof Typography;

const ProgressBox = styled(Box)(({ theme }) => ({
  display: 'flex',
  flexDirection: 'column',
  gap: theme.spacing(1),
}));

const ProgressText = styled(Typography)(({ theme }) => ({
  ...theme.typography.body2,
  fontWeight: 600,
  textAlign: 'right',
})) as typeof Typography;

const InfoText = styled(Typography)(({ theme }) => ({
  ...theme.typography.caption,
  textAlign: 'center',
  paddingTop: theme.spacing(1),
  borderTop: `1px solid ${theme.palette.divider}`,
})) as typeof Typography;
