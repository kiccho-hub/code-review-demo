'use client';

/**
 * APIキー未登録バナーコンポーネント
 * APIキーが未登録の場合に表示される警告バナー
 */

import { Key, Warning } from '@mui/icons-material';
import { Box, styled } from '@mui/material';
import { useRouter } from 'next/navigation';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { ROUTES } from '@/lib/constants';

interface ApiKeyBannerProps {
  /** APIキー登録状態 */
  isRegistered: boolean;
}

const ApiKeyBanner = ({ isRegistered }: ApiKeyBannerProps) => {
  const router = useRouter();

  // APIキーが登録済みの場合は何も表示しない
  if (isRegistered) {
    return null;
  }

  /**
   * 設定ページへ遷移
   */
  const handleNavigateToSettings = () => {
    router.push(ROUTES.SETTINGS);
  };

  return (
    <BannerWrapper>
      <Alert
        severity="warning"
        icon={<Warning />}
        action={
          <Button
            color="inherit"
            size="small"
            startIcon={<Key />}
            onClick={handleNavigateToSettings}
          >
            APIキーを登録
          </Button>
        }
      >
        <Box>
          OpenAI
          GPT-4oを有効化するにはAPIキーの登録が必要です。設定ページからOpenAI
          APIキーを登録してください。
        </Box>
      </Alert>
    </BannerWrapper>
  );
};

export default ApiKeyBanner;

// Styled Components

const BannerWrapper = styled(Box)(({ theme }) => ({
  marginBottom: theme.spacing(2),
}));
