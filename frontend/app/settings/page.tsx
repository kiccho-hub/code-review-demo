import { Container, Box, Typography } from '@mui/material';
import { ApiKeyManagement } from '@/components/features/ApiKeyManagement';

/**
 * 設定ページ
 * OpenAI APIキー管理を提供
 */
const SettingsPage = () => {
  return (
    <Container maxWidth="md">
      <Box sx={{ mt: 4, mb: 4 }}>
        {/* ページタイトル */}
        <Typography variant="h4" component="h1" gutterBottom>
          設定
        </Typography>

        <Typography variant="body2" color="text.secondary" sx={{ mb: 4 }}>
          アプリケーションの設定を管理します
        </Typography>

        {/* APIキー管理セクション */}
        <Box sx={{ mt: 4 }}>
          <ApiKeyManagement />
        </Box>
      </Box>
    </Container>
  );
};

export default SettingsPage;
