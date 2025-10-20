'use client';

import {
  Box,
  Button,
  Card,
  CardContent,
  LinearProgress,
  Typography,
  styled,
} from '@mui/material';
import { useEffect, useState } from 'react';
import {
  type ProgressReport,
  getTinySwallowService,
} from '@/lib/services/tinyswallow';

interface TinySwallowDownloaderProps {
  onDownloadComplete: () => void;
}

const TinySwallowDownloader = ({
  onDownloadComplete,
}: TinySwallowDownloaderProps) => {
  const [isDownloading, setIsDownloading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [statusText, setStatusText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isOnline, setIsOnline] = useState(true);

  const tinySwallowService = getTinySwallowService();

  // ネットワーク状態の監視
  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    setIsOnline(navigator.onLine);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // ダウンロード処理
  const handleDownload = async () => {
    if (!isOnline) {
      setError('オンライン接続が必要です');
      return;
    }

    setError(null);
    setIsDownloading(true);
    setProgress(0);
    setStatusText('モデルをダウンロードしています...');

    try {
      await tinySwallowService.downloadModel((report: ProgressReport) => {
        setProgress(report.progress * 100);
        setStatusText(report.text);
      });

      setStatusText('ダウンロード完了！');
      onDownloadComplete();
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : 'ダウンロードに失敗しました';
      setError(errorMessage);
      setStatusText('');
    } finally {
      setIsDownloading(false);
    }
  };

  // キャンセル処理
  const handleCancel = () => {
    tinySwallowService.cancelDownload();
    setIsDownloading(false);
    setProgress(0);
    setStatusText('');
    setError(null);
  };

  return (
    <DownloaderCard>
      <CardContent>
        {/* タイトル */}
        <TitleBox>
          <BirdIcon>🐦</BirdIcon>
          <Typography variant="h6" color="primary">
            TinySwallow-1.5Bを使用するには
          </Typography>
        </TitleBox>

        {/* 説明 */}
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          モデルのダウンロードが必要です
        </Typography>

        {/* エラーメッセージ */}
        {error && (
          <ErrorBox>
            <Typography variant="body2" color="error">
              {error}
            </Typography>
          </ErrorBox>
        )}

        {/* オフライン警告 */}
        {!isOnline && (
          <WarningBox>
            <Typography variant="body2">
              ⚠️ オフライン - モデルのダウンロードにはオンライン接続が必要です
            </Typography>
          </WarningBox>
        )}

        {/* プログレスバー（ダウンロード中のみ表示） */}
        {isDownloading && (
          <ProgressBox>
            <LinearProgress
              variant="determinate"
              value={progress}
              sx={{ mb: 1 }}
            />
            <Typography variant="caption" color="text.secondary">
              {statusText} {Math.round(progress)}%
            </Typography>
          </ProgressBox>
        )}

        {/* ボタンエリア */}
        <ButtonBox>
          {!isDownloading ? (
            <DownloadButton
              variant="contained"
              color="primary"
              onClick={handleDownload}
              disabled={!isOnline}
              fullWidth
            >
              TinySwallowをダウンロード
            </DownloadButton>
          ) : (
            <CancelButton variant="outlined" onClick={handleCancel} fullWidth>
              キャンセル
            </CancelButton>
          )}
        </ButtonBox>

        {/* 補足情報 */}
        <InfoBox>
          <Typography variant="caption" color="text.secondary">
            サイズ: 約900MB
          </Typography>
          <Typography variant="caption" color="text.secondary">
            完了後はオフラインでも利用可能
          </Typography>
        </InfoBox>
      </CardContent>
    </DownloaderCard>
  );
};

export default TinySwallowDownloader;

// Styled Components

const DownloaderCard = styled(Card)(({ theme }) => ({
  maxWidth: 500,
  margin: '0 auto',
  boxShadow: theme.shadows[3],
}));

const TitleBox = styled(Box)({
  display: 'flex',
  alignItems: 'center',
  gap: '12px',
  marginBottom: '8px',
});

const BirdIcon = styled('span')({
  fontSize: '32px',
});

const ErrorBox = styled(Box)(({ theme }) => ({
  padding: theme.spacing(1.5),
  backgroundColor: theme.palette.error.light,
  borderRadius: theme.shape.borderRadius,
  marginBottom: theme.spacing(2),
}));

const WarningBox = styled(Box)(({ theme }) => ({
  padding: theme.spacing(1.5),
  backgroundColor: theme.palette.warning.light,
  borderRadius: theme.shape.borderRadius,
  marginBottom: theme.spacing(2),
}));

const ProgressBox = styled(Box)(({ theme }) => ({
  marginBottom: theme.spacing(2),
}));

const ButtonBox = styled(Box)(({ theme }) => ({
  marginBottom: theme.spacing(2),
}));

const DownloadButton = styled(Button)({
  textTransform: 'none',
  fontWeight: 600,
  padding: '12px 24px',
});

const CancelButton = styled(Button)({
  textTransform: 'none',
  padding: '12px 24px',
});

const InfoBox = styled(Box)(({ theme }) => ({
  display: 'flex',
  flexDirection: 'column',
  gap: theme.spacing(0.5),
  paddingTop: theme.spacing(1),
  borderTop: `1px solid ${theme.palette.divider}`,
}));
